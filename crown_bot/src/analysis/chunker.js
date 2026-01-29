/**
 * Chunks messages into conversation blocks using either:
 * - Time windows (15-20 minutes)
 * - Message count (10-30 messages)
 * Whichever comes first.
 */

const CHUNK_TIME_WINDOW = parseInt(process.env.CHUNK_TIME_WINDOW_MINUTES || '15') * 60; // seconds
const MIN_CHUNK_SIZE = 10;
const MAX_CHUNK_SIZE = parseInt(process.env.CHUNK_MESSAGE_COUNT || '20');

export function chunkMessages(messages) {
  if (messages.length === 0) return [];
  
  const chunks = [];
  let currentChunk = [];
  let chunkStartTime = null;

  for (const message of messages) {
    // Skip bot messages and very short messages
    if (message.bot_id || !message.text || message.text.trim().length < 3) {
      continue;
    }

    // Initialize chunk
    if (currentChunk.length === 0) {
      chunkStartTime = message.timestamp;
      currentChunk.push(message);
      continue;
    }

    const timeDiff = message.timestamp - chunkStartTime;
    const messageCount = currentChunk.length;

    // Check if we should start a new chunk
    const timeWindowExceeded = timeDiff > CHUNK_TIME_WINDOW;
    const messageLimitReached = messageCount >= MAX_CHUNK_SIZE;

    if (timeWindowExceeded || messageLimitReached) {
      // Save current chunk if it meets minimum size
      if (currentChunk.length >= MIN_CHUNK_SIZE) {
        chunks.push(createChunk(currentChunk));
      }
      
      // Start new chunk
      currentChunk = [message];
      chunkStartTime = message.timestamp;
    } else {
      currentChunk.push(message);
    }
  }

  // Save final chunk if it meets minimum size
  if (currentChunk.length >= MIN_CHUNK_SIZE) {
    chunks.push(createChunk(currentChunk));
  }

  return chunks;
}

function createChunk(messages) {
  // Analyze chunk metadata
  const metadata = analyzeChunkMetadata(messages);
  
  return {
    channelId: messages[0].channel_id,
    startTimestamp: messages[0].timestamp,
    endTimestamp: messages[messages.length - 1].timestamp,
    messageCount: messages.length,
    messages: messages.map(m => ({
      userId: m.user_id,
      text: m.text,
      timestamp: m.timestamp,
      threadTs: m.thread_ts
    })),
    metadata
  };
}

function analyzeChunkMetadata(messages) {
  const uniqueUsers = new Set(messages.map(m => m.user_id));
  
  // Detect patterns
  const hasCodeBlocks = messages.some(m => m.text.includes('```'));
  const hasLinks = messages.some(m => /https?:\/\//.test(m.text));
  
  // Count questions and assertions
  let questionCount = 0;
  let assertionCount = 0;
  let decisionKeywords = 0;
  let insightKeywords = 0;
  let disagreementIndicators = 0;

  const decisionPatterns = /\b(decided|going with|let's do|we should|we'll|we're going to)\b/i;
  const insightPatterns = /\b(learned|realized|discovered|found out|turns out|interesting|noticed)\b/i;
  const disagreementPatterns = /\b(but|however|actually|disagree|different view|alternatively)\b/i;
  
  for (const message of messages) {
    const text = message.text.toLowerCase();
    
    if (text.includes('?')) questionCount++;
    if (text.includes('!') || /\b(we|i|this|that)\s+(is|are|was|were|will|should)\b/.test(text)) {
      assertionCount++;
    }
    
    if (decisionPatterns.test(message.text)) decisionKeywords++;
    if (insightPatterns.test(message.text)) insightKeywords++;
    if (disagreementPatterns.test(message.text)) disagreementIndicators++;
  }

  return {
    participantCount: uniqueUsers.size,
    hasCodeBlocks,
    hasLinks,
    questionCount,
    assertionCount,
    hasBackAndForth: uniqueUsers.size >= 2 && messages.length >= 6,
    hasDecisionMoment: decisionKeywords > 0,
    hasInsightLanguage: insightKeywords > 0,
    hasDisagreement: disagreementIndicators > 0
  };
}

export function shouldAnalyzeChunk(chunk, ignoredTopics = []) {
  const { metadata } = chunk;
  
  // Check if chunk contains ignored topics
  if (ignoredTopics.length > 0) {
    const chunkText = chunk.messages.map(m => m.text).join(' ').toLowerCase();
    for (const topic of ignoredTopics) {
      if (chunkText.includes(topic.toLowerCase())) {
        return false;
      }
    }
  }
  
  // Must have at least 2 participants for conversation
  if (metadata.participantCount < 2) {
    return false;
  }
  
  // Count qualifying signals
  let signals = 0;
  
  if (metadata.hasBackAndForth) signals++;
  if (metadata.assertionCount >= 3) signals++; // Opinionated statements
  if (metadata.hasDecisionMoment) signals++;
  if (metadata.hasInsightLanguage) signals++;
  if (metadata.hasDisagreement) signals++;
  
  // Bonus signals
  if (metadata.questionCount >= 2 && metadata.assertionCount >= 3) signals++; // Exploration
  
  // Need at least 2 signals to qualify
  return signals >= 2;
}

export function formatChunkForAnalysis(chunk) {
  const messages = chunk.messages.map((m, idx) => {
    return `[Speaker ${idx % 2 === 0 ? 'A' : 'B'}]: ${m.text}`;
  }).join('\n\n');
  
  const duration = Math.round((chunk.endTimestamp - chunk.startTimestamp) / 60);
  
  return {
    conversation: messages,
    metadata: {
      ...chunk.metadata,
      durationMinutes: duration,
      messageCount: chunk.messageCount
    }
  };
}
