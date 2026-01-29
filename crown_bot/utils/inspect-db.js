/**
 * Utility to inspect database contents
 * Run: node utils/inspect-db.js
 */

import Database from 'better-sqlite3';
import path from 'path';

const dbPath = process.env.DATABASE_PATH || './data/bot.db';
const db = new Database(dbPath);

console.log('\n👑 Crown Content Bot - Database Inspector\n');
console.log('='.repeat(50));

// Messages
const messageCount = db.prepare('SELECT COUNT(*) as count FROM messages').get();
console.log(`\n📝 Messages: ${messageCount.count}`);

if (messageCount.count > 0) {
  const recentMessages = db.prepare(`
    SELECT * FROM messages 
    ORDER BY timestamp DESC 
    LIMIT 5
  `).all();
  
  console.log('\nMost recent messages:');
  recentMessages.forEach(m => {
    const date = new Date(m.timestamp * 1000).toLocaleString();
    console.log(`  [${date}] ${m.text.substring(0, 60)}...`);
  });
}

// Chunks
const chunkCount = db.prepare('SELECT COUNT(*) as count FROM chunks').get();
const analyzedCount = db.prepare('SELECT COUNT(*) as count FROM chunks WHERE analyzed = 1').get();
console.log(`\n📦 Chunks: ${chunkCount.count} (${analyzedCount.count} analyzed)`);

if (chunkCount.count > 0) {
  const recentChunks = db.prepare(`
    SELECT * FROM chunks 
    ORDER BY created_at DESC 
    LIMIT 3
  `).all();
  
  console.log('\nRecent chunks:');
  recentChunks.forEach(c => {
    const date = new Date(c.created_at).toLocaleString();
    console.log(`  [${date}] ${c.message_count} messages, analyzed: ${c.analyzed ? 'yes' : 'no'}`);
  });
}

// Insights
const insightCount = db.prepare('SELECT COUNT(*) as count FROM insights').get();
const postWorthyCount = db.prepare('SELECT COUNT(*) as count FROM insights WHERE post_worthy = 1').get();
const deliveredCount = db.prepare('SELECT COUNT(*) as count FROM insights WHERE delivered = 1').get();

console.log(`\n💡 Insights: ${insightCount.count} (${postWorthyCount.count} post-worthy, ${deliveredCount.count} delivered)`);

if (postWorthyCount.count > 0) {
  const insights = db.prepare(`
    SELECT * FROM insights 
    WHERE post_worthy = 1
    ORDER BY created_at DESC 
    LIMIT 3
  `).all();
  
  console.log('\nRecent post-worthy insights:');
  insights.forEach(i => {
    const date = new Date(i.created_at).toLocaleString();
    console.log(`  [${date}] Confidence: ${(i.confidence * 100).toFixed(0)}%`);
    console.log(`  Insight: ${i.core_insight}`);
    console.log(`  Delivered: ${i.delivered ? 'yes' : 'no'}`);
    console.log('');
  });
}

// Bot state
const botState = db.prepare('SELECT * FROM bot_state').all();
console.log('⚙️  Bot State:');
botState.forEach(s => {
  console.log(`  ${s.key}: ${s.value}`);
});

// Ignored topics
const ignoredTopics = db.prepare('SELECT * FROM ignored_topics').all();
if (ignoredTopics.length > 0) {
  console.log(`\n🚫 Ignored Topics: ${ignoredTopics.length}`);
  ignoredTopics.forEach(t => {
    console.log(`  - ${t.topic}`);
  });
}

console.log('\n' + '='.repeat(50));
console.log(`\n📍 Database: ${path.resolve(dbPath)}\n`);

db.close();
