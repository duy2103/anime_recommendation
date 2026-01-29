import Database from 'better-sqlite3';
import path from 'path';

const dbPath = process.env.DATABASE_PATH || './data/bot.db';
const db = new Database(dbPath);

// Message queries
export const saveMessage = db.prepare(`
  INSERT OR REPLACE INTO messages (id, channel_id, user_id, text, timestamp, thread_ts)
  VALUES (?, ?, ?, ?, ?, ?)
`);

export const getRecentMessages = db.prepare(`
  SELECT * FROM messages
  WHERE channel_id = ? AND timestamp > ?
  ORDER BY timestamp ASC
`);

export const getMessagesSince = db.prepare(`
  SELECT * FROM messages
  WHERE channel_id = ? AND timestamp >= ?
  ORDER BY timestamp ASC
`);

// Chunk queries
export const saveChunk = db.prepare(`
  INSERT INTO chunks (channel_id, start_timestamp, end_timestamp, message_count, messages_json)
  VALUES (?, ?, ?, ?, ?)
`);

export const getUnanalyzedChunks = db.prepare(`
  SELECT * FROM chunks WHERE analyzed = 0 ORDER BY created_at ASC
`);

export const markChunkAnalyzed = db.prepare(`
  UPDATE chunks SET analyzed = 1 WHERE id = ?
`);

export const getChunkById = db.prepare(`
  SELECT * FROM chunks WHERE id = ?
`);

// Insight queries
export const saveInsight = db.prepare(`
  INSERT INTO insights 
  (chunk_id, post_worthy, confidence, core_insight, why_it_works, suggested_angle, risk_flags, linkedin_draft, x_draft)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

export const getUndeliveredInsights = db.prepare(`
  SELECT i.*, c.messages_json, c.start_timestamp, c.end_timestamp
  FROM insights i
  JOIN chunks c ON i.chunk_id = c.id
  WHERE i.delivered = 0 AND i.post_worthy = 1
  ORDER BY i.created_at DESC
`);

export const getTodayInsights = db.prepare(`
  SELECT i.*, c.messages_json, c.start_timestamp, c.end_timestamp
  FROM insights i
  JOIN chunks c ON i.chunk_id = c.id
  WHERE i.post_worthy = 1 AND DATE(i.created_at) = DATE('now')
  ORDER BY i.created_at DESC
`);

export const markInsightDelivered = db.prepare(`
  UPDATE insights SET delivered = 1 WHERE id = ?
`);

export const getLastInsight = db.prepare(`
  SELECT i.*, c.messages_json
  FROM insights i
  JOIN chunks c ON i.chunk_id = c.id
  WHERE i.post_worthy = 1
  ORDER BY i.created_at DESC
  LIMIT 1
`);

// Bot state queries
export const getBotState = db.prepare(`
  SELECT value FROM bot_state WHERE key = ?
`);

export const setBotState = db.prepare(`
  INSERT OR REPLACE INTO bot_state (key, value, updated_at)
  VALUES (?, ?, CURRENT_TIMESTAMP)
`);

// Ignored topics queries
export const addIgnoredTopic = db.prepare(`
  INSERT OR IGNORE INTO ignored_topics (topic) VALUES (?)
`);

export const getIgnoredTopics = db.prepare(`
  SELECT topic FROM ignored_topics
`);

export const removeIgnoredTopic = db.prepare(`
  DELETE FROM ignored_topics WHERE topic = ?
`);

// Helper functions
export function isPaused() {
  const result = getBotState.get('paused');
  return result?.value === 'true';
}

export function setPaused(paused) {
  setBotState.run('paused', paused ? 'true' : 'false');
}

export function getLastDigestDate() {
  const result = getBotState.get('last_digest_date');
  return result?.value || null;
}

export function setLastDigestDate(date) {
  setBotState.run('last_digest_date', date);
}

// Cleanup old data (optional, run periodically)
export const cleanupOldMessages = db.prepare(`
  DELETE FROM messages WHERE timestamp < ?
`);

export default db;
