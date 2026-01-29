# 👑 START HERE - Crown Content Bot

## What You Have

A **complete, production-ready Slack bot** that:
- Listens to founder conversations
- Finds genuinely post-worthy insights  
- Suggests LinkedIn and X post drafts
- Stays silent unless it finds something valuable

**Silence is success.** The bot is quiet by design.

---

## Quick Start (5 minutes)

### 1. Install Dependencies

```bash
npm install
```

### 2. Initialize Database

```bash
npm run db:init
```

### 3. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` with your tokens:
- `SLACK_BOT_TOKEN` - From your Slack app
- `SLACK_APP_TOKEN` - From Slack Socket Mode
- `SLACK_CHANNEL_ID` - Your target channel
- `OPENAI_API_KEY` - From OpenAI

**Don't have these yet?** See **SETUP.md** for step-by-step Slack app creation.

### 4. Run the Bot

```bash
npm start
```

You should see:
```
✅ Crown Content Bot is running!
📢 Monitoring channel: C123456789
🧠 Model: gpt-4-turbo-preview
```

---

## Test It

Generate a test conversation:

```bash
node examples/generate-test-conversation.js
```

Wait 5 minutes, check your Slack channel for the bot's suggestion.

---

## Commands

Once running, use in Slack:

- `/contentbot-status` - Check bot state
- `/contentbot-today` - Show today's suggestions
- `/contentbot-pause` - Pause analysis
- `/contentbot-resume` - Resume analysis
- `/contentbot-why` - Explain last suggestion
- `/contentbot-ignore <topic>` - Filter topics

---

## Documentation

- **SETUP.md** → Step-by-step Slack app setup
- **DEMO.md** → See it in action with examples
- **ARCHITECTURE.md** → How it works technically
- **TROUBLESHOOTING.md** → Fix common issues
- **BUILD_COMPLETE.md** → Full project overview

---

## What Happens?

1. Bot monitors your Slack channel
2. Groups messages into conversation chunks (15-20 min windows)
3. Filters noise with signal detection (90% filtered out)
4. Analyzes promising chunks with GPT-4
5. Generates LinkedIn + X drafts if post-worthy
6. Delivers via end-of-day digest (default 6 PM)
7. High-confidence insights (>85%) sent immediately

---

## Expected Behavior

- **Most of the time:** Bot is silent ← This is GOOD
- **1-3 times per day:** Bot suggests a post
- **When it suggests:** Should make you think "oh, that IS valuable"

If it's suggesting 10+ posts per day, it's too noisy. Tune the thresholds.

---

## Deploy to Production

### Fly.io (Recommended)

```bash
fly launch
fly secrets set SLACK_BOT_TOKEN=xoxb-...
fly secrets set SLACK_APP_TOKEN=xapp-...
fly secrets set SLACK_CHANNEL_ID=C...
fly secrets set OPENAI_API_KEY=sk-...
fly deploy
```

Cost: ~$6/month hosting + $15-25/month OpenAI

### Other Options

- **Render:** Free tier available, see SETUP.md
- **VPS + PM2:** See ARCHITECTURE.md

---

## Troubleshooting

**Bot not starting?**
- Check `.env` has all 4 required variables
- Verify tokens are correct (no placeholder values)

**No messages detected?**
- Invite bot to channel: `/invite @Crown Content Bot`
- Check console for "Saved message" logs

**No suggestions?**
- This is normal! Bot is quiet by default
- Try test conversation: `node examples/generate-test-conversation.js`
- Check `/contentbot-status`

**More help:** See TROUBLESHOOTING.md

---

## Support & Utilities

**Check database:**
```bash
node utils/inspect-db.js
```

**View logs:**
- Console output shows everything
- Watch for "🧠 Judgment" lines

**Adjust settings:**
- Edit `.env` for thresholds
- See ARCHITECTURE.md for tuning guide

---

## Files You Need to Know

| File | Purpose |
|------|---------|
| `.env` | Your configuration (tokens, settings) |
| `src/index.js` | Main entry point |
| `data/bot.db` | Database (auto-created) |
| `package.json` | Dependencies |

**Don't edit:** `node_modules/`, `data/` - auto-generated

---

## Success Checklist

- [ ] Dependencies installed (`npm install`)
- [ ] Database initialized (`npm run db:init`)
- [ ] `.env` configured with real tokens
- [ ] Slack app created and installed
- [ ] Bot invited to target channel
- [ ] Bot starts without errors
- [ ] Test conversation works
- [ ] Slash commands respond

Once all checked → **You're ready!**

---

## Remember

**This bot is designed to be quiet.**

It's not broken if it's not posting constantly. It's working correctly.

When it does suggest something, that suggestion should be valuable.

---

**Need help?** Read the docs in this order:
1. SETUP.md (if you haven't configured Slack yet)
2. DEMO.md (to see it in action)
3. TROUBLESHOOTING.md (if something's not working)

**Ready to go?** → `npm start`

👑 **Let conversations become content**
