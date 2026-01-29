/**
 * Slash command handlers
 */

import { isPaused, setPaused, getIgnoredTopics, addIgnoredTopic, getTodayInsights, getLastInsight, markInsightDelivered } from '../database/queries.js';
import { sendMessage } from './slack-client.js';
import { deliverInsight } from './message-handler.js';
import { formatDraftsForSlack } from '../analysis/content-drafter.js';

export function registerCommands(app) {
  // /contentbot pause
  app.command('/contentbot-pause', async ({ command, ack, respond }) => {
    await ack();
    
    setPaused(true);
    await respond('⏸️  Content analysis paused. Use `/contentbot-resume` to restart.');
  });
  
  // /contentbot resume
  app.command('/contentbot-resume', async ({ command, ack, respond }) => {
    await ack();
    
    setPaused(false);
    await respond('▶️  Content analysis resumed.');
  });
  
  // /contentbot today
  app.command('/contentbot-today', async ({ command, ack, respond, client }) => {
    await ack();
    
    const insights = getTodayInsights.all();
    
    if (insights.length === 0) {
      await respond('No post-worthy conversations found today.');
      return;
    }
    
    await respond(`📊 *Today's Post Suggestions* (${insights.length} found)\n`);
    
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
        command.channel_id,
        `Post suggestion (${(judgment.confidence * 100).toFixed(0)}% confidence)`,
        message.blocks
      );
    }
  });
  
  // /contentbot why
  app.command('/contentbot-why', async ({ command, ack, respond }) => {
    await ack();
    
    const insight = getLastInsight.get();
    
    if (!insight) {
      await respond('No recent suggestions to explain.');
      return;
    }
    
    const messages = JSON.parse(insight.messages_json || '[]');
    const conversation = messages
      .map((m, idx) => `[Speaker ${idx % 2 === 0 ? 'A' : 'B'}]: ${m.text}`)
      .join('\n');
    
    const explanation = `
*Why this was suggested:*

*Core Insight:* ${insight.core_insight}

*Why it works:* ${insight.why_it_works}

*Suggested angle:* ${insight.suggested_angle}

*Confidence:* ${(insight.confidence * 100).toFixed(0)}%

*Original conversation snippet:*
\`\`\`
${conversation.substring(0, 500)}${conversation.length > 500 ? '...' : ''}
\`\`\`
    `.trim();
    
    await respond(explanation);
  });
  
  // /contentbot ignore-topic <text>
  app.command('/contentbot-ignore', async ({ command, ack, respond }) => {
    await ack();
    
    const topic = command.text.trim();
    
    if (!topic) {
      const topics = getIgnoredTopics.all();
      if (topics.length === 0) {
        await respond('No ignored topics. Use `/contentbot-ignore <topic>` to add one.');
      } else {
        const list = topics.map(t => `• ${t.topic}`).join('\n');
        await respond(`*Ignored topics:*\n${list}\n\nUse \`/contentbot-ignore <topic>\` to add more.`);
      }
      return;
    }
    
    try {
      addIgnoredTopic.run(topic);
      await respond(`✅ Added "${topic}" to ignored topics.`);
    } catch (error) {
      if (error.message.includes('UNIQUE constraint')) {
        await respond(`"${topic}" is already in the ignored list.`);
      } else {
        console.error('Error adding ignored topic:', error);
        await respond('Error adding topic to ignore list.');
      }
    }
  });
  
  // /contentbot status
  app.command('/contentbot-status', async ({ command, ack, respond }) => {
    await ack();
    
    const paused = isPaused();
    const ignoredTopics = getIgnoredTopics.all();
    const todayInsights = getTodayInsights.all();
    
    const status = `
*Content Bot Status*

*Analysis:* ${paused ? '⏸️  Paused' : '▶️  Active'}
*Today's suggestions:* ${todayInsights.length}
*Ignored topics:* ${ignoredTopics.length}

${paused ? 'Use `/contentbot-resume` to resume analysis.' : ''}
    `.trim();
    
    await respond(status);
  });
  
  console.log('✅ Registered slash commands');
}

// Note: In Slack, these need to be registered as:
// /contentbot with subcommands, or individual commands
// For simplicity, using separate commands here
