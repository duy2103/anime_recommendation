/**
 * Message ingestion and processing
 */

import { saveMessage, getMessagesSince } from '../database/queries.js';
import { chunkMessages } from '../analysis/chunker.js';
import { detectSignals } from '../analysis/signal-detector.js';
import { judgeInsight, shouldDraft, isHighConfidence } from '../analysis/insight-judge.js';
import { draftContent, formatDraftsForSlack } from '../analysis/content-drafter.js';
import { sanitizeChunkBeforeAnalysis, checkForSensitiveContent } from '../analysis/privacy-filter.js';
import { saveChunk, saveInsight, markChunkAnalyzed, getIgnoredTopics } from '../database/queries.js';
import { sendMessage } from './slack-client.js';

const ANALYSIS_INTERVAL = 5 * 60 * 1000; // 5 minutes
let analysisTimer = null;

export function startMessageHandler(app, channelId) {
  // Listen for new messages
  app.message(async ({ message, client }) => {
    // Only process messages from target channel
    if (message.channel !== channelId) return;
    
    // Skip bot messages and message edits
    if (message.subtype && message.subtype !== 'thread_broadcast') return;
    
    try {
      // Save message to database
      saveMessage.run(
        message.ts,
        message.channel,
        message.user,
        message.text || '',
        parseFloat(message.ts),
        message.thread_ts || null
      );
      
      console.log(`📝 Saved message from user ${message.user}`);
    } catch (error) {
      console.error('Error saving message:', error);
    }
  });
  
  // Start periodic analysis
  if (!analysisTimer) {
    analysisTimer = setInterval(() => {
      analyzeRecentChunks(app, channelId).catch(console.error);
    }, ANALYSIS_INTERVAL);
    
    console.log(`⏰ Started analysis timer (every ${ANALYSIS_INTERVAL / 1000 / 60} minutes)`);
  }
  
  // Do initial analysis
  setTimeout(() => {
    analyzeRecentChunks(app, channelId).catch(console.error);
  }, 10000); // Wait 10s after start
}

export function stopMessageHandler() {
  if (analysisTimer) {
    clearInterval(analysisTimer);
    analysisTimer = null;
    console.log('⏰ Stopped analysis timer');
  }
}

async function analyzeRecentChunks(app, channelId) {
  console.log('🔍 Starting chunk analysis...');
  
  try {
    // Get messages from last 2 hours
    const twoHoursAgo = Date.now() / 1000 - (2 * 60 * 60);
    const messages = getMessagesSince.all(channelId, twoHoursAgo);
    
    if (messages.length === 0) {
      console.log('No new messages to analyze');
      return;
    }
    
    console.log(`Found ${messages.length} recent messages`);
    
    // Create chunks
    const chunks = chunkMessages(messages);
    console.log(`Created ${chunks.length} chunks`);
    
    if (chunks.length === 0) return;
    
    // Get ignored topics
    const ignoredTopicsRows = getIgnoredTopics.all();
    const ignoredTopics = ignoredTopicsRows.map(r => r.topic);
    
    // Analyze each chunk
    for (const chunk of chunks) {
      await analyzeChunk(app, channelId, chunk, ignoredTopics);
    }
    
    console.log('✅ Chunk analysis complete');
  } catch (error) {
    console.error('Error in chunk analysis:', error);
  }
}

async function analyzeChunk(app, channelId, chunk, ignoredTopics) {
  // Save chunk to database
  const result = saveChunk.run(
    chunk.channelId,
    chunk.startTimestamp,
    chunk.endTimestamp,
    chunk.messageCount,
    JSON.stringify(chunk.messages)
  );
  
  const chunkId = result.lastInsertRowid;
  console.log(`📦 Created chunk ${chunkId} with ${chunk.messageCount} messages`);
  
  try {
    // Step 1: Signal detection
    const signalResult = detectSignals(chunk, ignoredTopics);
    
    if (!signalResult.qualified) {
      console.log(`⏭️  Chunk ${chunkId} failed signal detection: ${signalResult.reason}`);
      markChunkAnalyzed.run(chunkId);
      return;
    }
    
    console.log(`✓ Chunk ${chunkId} passed signal detection (${signalResult.signals.length} signals)`);
    
    // Step 2: Sanitize before LLM
    const sanitizedChunk = sanitizeChunkBeforeAnalysis(chunk);
    
    // Step 3: Insight judgment (LLM Pass #1)
    const judgment = await judgeInsight(sanitizedChunk, signalResult);
    
    console.log(`🧠 Judgment for chunk ${chunkId}: post_worthy=${judgment.post_worthy}, confidence=${judgment.confidence}`);
    
    if (!shouldDraft(judgment)) {
      // Save negative judgment
      saveInsight.run(
        chunkId,
        0, // not post-worthy
        judgment.confidence,
        judgment.core_insight,
        judgment.why_it_works,
        judgment.suggested_angle,
        JSON.stringify(judgment.risk_flags),
        null,
        null
      );
      
      markChunkAnalyzed.run(chunkId);
      return;
    }
    
    // Step 4: Content drafting (LLM Pass #2)
    console.log(`✍️  Drafting content for chunk ${chunkId}...`);
    const drafts = await draftContent(sanitizedChunk, judgment);
    
    // Step 5: Save insight with drafts
    const insightResult = saveInsight.run(
      chunkId,
      1, // post-worthy
      judgment.confidence,
      judgment.core_insight,
      judgment.why_it_works,
      judgment.suggested_angle,
      JSON.stringify(judgment.risk_flags),
      drafts.linkedin,
      drafts.x
    );
    
    const insightId = insightResult.lastInsertRowid;
    
    // Step 6: Decide on delivery
    const highConfidence = isHighConfidence(judgment);
    
    if (highConfidence) {
      // Send immediately for high-confidence insights
      console.log(`🚀 High confidence (${judgment.confidence}) - sending immediately`);
      await deliverInsight(app, channelId, {
        id: insightId,
        ...judgment,
        linkedin_draft: drafts.linkedin,
        x_draft: drafts.x
      });
    } else {
      console.log(`📌 Saved for end-of-day digest (confidence: ${judgment.confidence})`);
    }
    
    markChunkAnalyzed.run(chunkId);
  } catch (error) {
    console.error(`Error analyzing chunk ${chunkId}:`, error);
    markChunkAnalyzed.run(chunkId);
  }
}

async function deliverInsight(app, channelId, insight) {
  const drafts = {
    linkedin: insight.linkedin_draft,
    x: insight.x_draft
  };
  
  const judgment = {
    confidence: insight.confidence,
    core_insight: insight.core_insight,
    suggested_angle: insight.suggested_angle,
    risk_flags: typeof insight.risk_flags === 'string' 
      ? JSON.parse(insight.risk_flags) 
      : insight.risk_flags
  };
  
  const message = formatDraftsForSlack(drafts, judgment);
  
  await sendMessage(
    app,
    channelId,
    `Post suggestion (${(judgment.confidence * 100).toFixed(0)}% confidence)`,
    message.blocks
  );
  
  // Mark as delivered
  const { markInsightDelivered } = await import('../database/queries.js');
  markInsightDelivered.run(insight.id);
}

export { analyzeRecentChunks, deliverInsight };
