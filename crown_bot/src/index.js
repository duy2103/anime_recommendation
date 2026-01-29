/**
 * Crown Content Bot - Main Entry Point
 * 
 * A Slack bot that suggests LinkedIn and X post ideas from founder conversations.
 * Silence is success. Only speaks when it finds genuinely post-worthy insights.
 */

import 'dotenv/config';
import { createSlackApp } from './bot/slack-client.js';
import { startMessageHandler, stopMessageHandler } from './bot/message-handler.js';
import { registerCommands } from './bot/commands.js';
import { startDigestScheduler, stopDigestScheduler } from './scheduler/digest.js';
import { isPaused } from './database/queries.js';

// Validate environment variables
const requiredEnvVars = [
  'SLACK_BOT_TOKEN',
  'SLACK_APP_TOKEN',
  'SLACK_CHANNEL_ID',
  'OPENAI_API_KEY'
];

for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    console.error(`❌ Missing required environment variable: ${envVar}`);
    process.exit(1);
  }
}

const CHANNEL_ID = process.env.SLACK_CHANNEL_ID;

async function main() {
  console.log('👑 Crown Content Bot starting...\n');
  
  // Create Slack app
  const app = createSlackApp();
  
  // Register slash commands
  registerCommands(app);
  
  // Start message handler
  if (!isPaused()) {
    startMessageHandler(app, CHANNEL_ID);
  } else {
    console.log('⏸️  Bot is paused. Use /contentbot-resume to start.');
  }
  
  // Start digest scheduler
  startDigestScheduler(app, CHANNEL_ID);
  
  // Handle errors
  app.error(async (error) => {
    console.error('⚠️  Error:', error);
  });
  
  // Start the app
  await app.start();
  
  console.log('\n✅ Crown Content Bot is running!');
  console.log(`📢 Monitoring channel: ${CHANNEL_ID}`);
  console.log(`🧠 Model: ${process.env.OPENAI_MODEL || 'gpt-4-turbo-preview'}`);
  console.log(`⏰ Digest time: ${process.env.DIGEST_HOUR || '18'}:00`);
  console.log('\n💡 Remember: Silence is success.\n');
}

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\n👋 Shutting down gracefully...');
  stopMessageHandler();
  stopDigestScheduler();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n\n👋 Shutting down gracefully...');
  stopMessageHandler();
  stopDigestScheduler();
  process.exit(0);
});

// Start the bot
main().catch(error => {
  console.error('❌ Fatal error:', error);
  process.exit(1);
});
