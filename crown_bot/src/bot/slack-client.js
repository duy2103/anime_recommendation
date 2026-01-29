/**
 * Slack Socket Mode Client Setup
 */

import { App } from '@slack/bolt';

export function createSlackApp() {
  const app = new App({
    token: process.env.SLACK_BOT_TOKEN,
    appToken: process.env.SLACK_APP_TOKEN,
    socketMode: true,
    logLevel: process.env.LOG_LEVEL || 'info'
  });

  return app;
}

export async function sendMessage(app, channel, text, blocks = null) {
  try {
    const result = await app.client.chat.postMessage({
      channel,
      text,
      blocks: blocks || undefined,
      unfurl_links: false,
      unfurl_media: false
    });
    return result;
  } catch (error) {
    console.error('Error sending message:', error);
    throw error;
  }
}

export async function getChannelHistory(app, channel, oldest = null, limit = 100) {
  try {
    const result = await app.client.conversations.history({
      channel,
      oldest: oldest || undefined,
      limit
    });
    return result.messages || [];
  } catch (error) {
    console.error('Error fetching channel history:', error);
    throw error;
  }
}

export async function getUserInfo(app, userId) {
  try {
    const result = await app.client.users.info({
      user: userId
    });
    return result.user;
  } catch (error) {
    console.error('Error fetching user info:', error);
    return null;
  }
}
