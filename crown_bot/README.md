# Crown Content Bot 👑

A Slack bot that passively observes founder conversations and suggests high-quality LinkedIn and X post ideas.

## Philosophy

**Silence is success.** This bot only speaks when it finds genuinely post-worthy insights. It's an editor, not a content marketer.

## Features

- 🎯 **Passive listening** - Monitors conversations without interrupting
- 🧠 **Smart chunking** - Groups messages into meaningful conversation blocks
- 🔍 **Signal detection** - Pre-filters noise before LLM analysis
- ✍️ **Dual drafting** - Generates both LinkedIn and X post suggestions
- 🔒 **Privacy-first** - Automatically redacts sensitive information
- 📊 **End-of-day digest** - Summary of post-worthy conversations

## Setup

### 1. Create Slack App

1. Go to [api.slack.com/apps](https://api.slack.com/apps)
2. Click "Create New App" → "From scratch"
3. Enable **Socket Mode** (Settings → Socket Mode)
4. Add Bot Token Scopes:
   - `channels:history`
   - `channels:read`
   - `chat:write`
5. Install app to your workspace
6. Copy tokens:
   - Bot Token (starts with `xoxb-`)
   - App-Level Token (starts with `xapp-`)

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment

```bash
cp .env.example .env
# Edit .env with your tokens and channel ID
```

### 4. Initialize Database

```bash
npm run db:init
```

### 5. Start Bot

```bash
npm start
```

## Commands

- `/contentbot pause` - Stop analyzing new conversations
- `/contentbot resume` - Resume analysis
- `/contentbot today` - Show today's suggestions
- `/contentbot why` - Explain reasoning for last suggestion
- `/contentbot ignore-topic <text>` - Add topic to ignore list

## How It Works

1. **Message Batching** - Groups messages into 15-20 min windows or 10-30 message chunks
2. **Signal Detection** - Filters using heuristics (back-and-forth, insights, decisions)
3. **Insight Judgment** - LLM evaluates if conversation has public value
4. **Content Drafting** - Generates polished LinkedIn + X drafts
5. **Privacy Redaction** - Removes names, metrics, sensitive info
6. **Delivery** - End-of-day digest or high-confidence real-time nudge

## Architecture

```
src/
├── index.js              # Main entry point
├── bot/
│   ├── slack-client.js   # Slack Socket Mode setup
│   ├── message-handler.js # Message ingestion logic
│   └── commands.js       # Slash command handlers
├── analysis/
│   ├── chunker.js        # Conversation chunking
│   ├── signal-detector.js # Pre-LLM filtering
│   ├── insight-judge.js  # LLM Pass #1: Is it post-worthy?
│   ├── content-drafter.js # LLM Pass #2: Generate drafts
│   └── privacy-filter.js # Redaction logic
├── database/
│   ├── init.js           # Database schema
│   └── queries.js        # SQL operations
└── scheduler/
    └── digest.js         # End-of-day summary
```

## Non-Goals

❌ Auto-posting  
❌ Analytics dashboards  
❌ Engagement metrics  
❌ Multi-channel support  
❌ Generic summaries  

This is a private founder tool focused on quality over quantity.

## License

MIT
