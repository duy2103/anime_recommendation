/**
 * End-of-day digest scheduler
 */

import { getUndeliveredInsights, markInsightDelivered, getLastDigestDate, setLastDigestDate } from '../database/queries.js';
import { sendMessage } from '../bot/slack-client.js';
import { formatDraftsForSlack } from '../analysis/content-drafter.js';

const DIGEST_HOUR = parseInt(process.env.DIGEST_HOUR || '18'); // 6 PM default
let digestTimer = null;

export function startDigestScheduler(app, channelId) {
  // Check every hour if it's time for digest
  digestTimer = setInterval(async () => {
    await checkAndSendDigest(app, channelId);
  }, 60 * 60 * 1000); // Every hour
  
  console.log(`📅 Started digest scheduler (daily at ${DIGEST_HOUR}:00)`);
  
  // Also check immediately on start
  setTimeout(() => checkAndSendDigest(app, channelId), 5000);
}

export function stopDigestScheduler() {
  if (digestTimer) {
    clearInterval(digestTimer);
    digestTimer = null;
    console.log('📅 Stopped digest scheduler');
  }
}

async function checkAndSendDigest(app, channelId) {
  const now = new Date();
  const currentHour = now.getHours();
  const today = now.toISOString().split('T')[0];
  const lastDigest = getLastDigestDate();
  
  // Only send if:
  // 1. It's the digest hour (or past it)
  // 2. We haven't sent today's digest yet
  if (currentHour >= DIGEST_HOUR && lastDigest !== today) {
    await sendDigest(app, channelId);
    setLastDigestDate(today);
  }
}

async function sendDigest(app, channelId) {
  const insights = getUndeliveredInsights.all();
  
  if (insights.length === 0) {
    console.log('📭 No insights to deliver in digest');
    // Optionally send "nothing today" message
    // await sendMessage(app, channelId, '✨ No post-worthy conversations detected today. Silence is success!');
    return;
  }
  
  console.log(`📬 Sending end-of-day digest with ${insights.length} insights`);
  
  // Send summary header
  const header = {
    blocks: [
      {
        type: 'header',
        text: {
          type: 'plain_text',
          text: '📊 Daily Content Digest'
        }
      },
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `Today, *${insights.length}* conversation${insights.length > 1 ? 's' : ''} could become posts.`
        }
      },
      {
        type: 'divider'
      }
    ]
  };
  
  await sendMessage(
    app,
    channelId,
    `Daily Content Digest - ${insights.length} suggestions`,
    header.blocks
  );
  
  // Send each insight
  for (const insight of insights) {
    const drafts = {
      linkedin: insight.linkedin_draft,
      x: insight.x_draft
    };
    
    const judgment = {
      confidence: insight.confidence,
      core_insight: insight.core_insight,
      suggested_angle: insight.suggested_angle,
      risk_flags: JSON.parse(insight.risk_flags || '["none"]')
    };
    
    const message = formatDraftsForSlack(drafts, judgment);
    
    await sendMessage(
      app,
      channelId,
      `Post suggestion (${(judgment.confidence * 100).toFixed(0)}% confidence)`,
      message.blocks
    );
    
    // Mark as delivered
    markInsightDelivered.run(insight.id);
    
    // Small delay between messages
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  console.log('✅ Digest sent successfully');
}

export { sendDigest };
