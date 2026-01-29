# Crown Content Bot - Troubleshooting Guide

## Common Issues and Solutions

### 1. Bot Not Starting

#### Error: "Missing required environment variable"

**Cause:** `.env` file is missing or incomplete.

**Solution:**
```bash
# Copy template
cp .env.example .env

# Edit with your values
nano .env  # or vim, code, etc.
```

Make sure ALL these are set:
- `SLACK_BOT_TOKEN`
- `SLACK_APP_TOKEN`
- `SLACK_CHANNEL_ID`
- `OPENAI_API_KEY`

#### Error: "ECONNREFUSED" or "socket hang up"

**Cause:** Invalid Slack tokens or network issue.

**Solution:**
1. Verify tokens in Slack app settings
2. Regenerate if needed
3. Check your internet connection
4. Try again

### 2. Bot Not Analyzing Messages

#### No analysis happening

**Check 1: Is the bot paused?**
```
/contentbot-status
```

If paused, resume:
```
/contentbot-resume
```

**Check 2: Is the bot in the channel?**

In Slack channel:
```
/invite @Crown Content Bot
```

**Check 3: Are there enough messages?**

Bot requires:
- Minimum 10 messages in a chunk
- Back-and-forth between 2+ people
- Conversation within 15-20 minutes

**Check 4: Look at console logs**

You should see:
```
📝 Saved message from user U01...
🔍 Starting chunk analysis...
```

If not, messages aren't being received.

### 3. No Suggestions Generated

#### Messages analyzed but no suggestions

This is actually **NORMAL and GOOD**.

The bot is designed to be **silent most of the time**.

**Expected behavior:**
- 90%+ of conversations get filtered out
- Only genuinely post-worthy insights pass through
- Silence = the bot is working correctly

**To verify it's working:**

1. Generate a test conversation:
```bash
node examples/generate-test-conversation.js
```

2. Wait 5 minutes for analysis

3. Check console for:
```
✓ Chunk passed signal detection
🧠 Judgment: post_worthy=true
```

#### Inspect what's happening:

```bash
node utils/inspect-db.js
```

This shows:
- How many messages stored
- How many chunks created
- How many insights generated

### 4. Slash Commands Not Working

#### Error: "Command not found"

**Cause:** Commands not registered in Slack.

**Solution:**

1. Go to your Slack App settings
2. Navigate to **Slash Commands**
3. Add each command:
   - `/contentbot-pause`
   - `/contentbot-resume`
   - `/contentbot-today`
   - `/contentbot-why`
   - `/contentbot-ignore`
   - `/contentbot-status`

4. For Socket Mode, leave Request URL **blank**

5. Reinstall app to workspace

#### Commands registered but not responding

**Check:** Is the bot running?

Look for this in console:
```
✅ Registered slash commands
✅ Crown Content Bot is running!
```

**Try:** Restart the bot
```bash
# Stop with Ctrl+C
# Restart
npm start
```

### 5. OpenAI API Errors

#### Error: "Invalid API key"

**Solution:**
1. Check your key at https://platform.openai.com/api-keys
2. Update `.env`:
   ```
   OPENAI_API_KEY=sk-your-actual-key
   ```
3. Restart bot

#### Error: "Rate limit exceeded"

**Cause:** Too many API calls or free tier limit.

**Solutions:**

**Option 1:** Wait a few minutes, then resume

**Option 2:** Reduce analysis frequency

Edit `src/bot/message-handler.js`:
```javascript
const ANALYSIS_INTERVAL = 10 * 60 * 1000; // Change from 5 to 10 minutes
```

**Option 3:** Use cheaper model

Edit `.env`:
```
OPENAI_MODEL=gpt-3.5-turbo
```

Note: May reduce quality.

#### Error: "Insufficient quota"

**Cause:** Out of OpenAI credits.

**Solution:**
1. Check usage: https://platform.openai.com/usage
2. Add payment method if needed
3. Upgrade plan if on free tier

### 6. Database Issues

#### Error: "Database is locked"

**Cause:** Multiple instances running or file permissions.

**Solution:**

1. Stop all bot instances
2. Check for zombie processes:
   ```bash
   ps aux | grep node
   kill <process-id>  # if needed
   ```

3. Reset database:
   ```bash
   rm -rf data/
   npm run db:init
   ```

4. Restart bot

#### Database file missing

**Solution:**
```bash
npm run db:init
```

### 7. Permission Errors

#### Error: "channel_not_found"

**Cause:** Bot not invited to channel.

**Solution:**

In the Slack channel:
```
/invite @Crown Content Bot
```

#### Error: "not_authed" or "invalid_auth"

**Cause:** Wrong token or insufficient scopes.

**Solution:**

1. Go to Slack App settings → **OAuth & Permissions**
2. Verify these scopes are added:
   - `channels:history`
   - `channels:read`
   - `chat:write`
   - `commands`

3. Click **Reinstall App**
4. Copy new Bot Token
5. Update `.env`
6. Restart bot

### 8. Deployment Issues

#### Fly.io: "Failed to mount volume"

**Solution:**
```bash
# Create volume first
fly volumes create bot_data --size 1

# Then deploy
fly deploy
```

#### Fly.io: "Health checks failing"

**Cause:** Slack Socket Mode doesn't need HTTP endpoint.

**Solution:**

Remove health checks from `fly.toml`:
```toml
# Delete or comment out:
# [[services.tcp_checks]]
```

#### Environment variables not loading

**Solution:**

Set secrets in Fly.io:
```bash
fly secrets set SLACK_BOT_TOKEN=xoxb-...
fly secrets set SLACK_APP_TOKEN=xapp-...
fly secrets set SLACK_CHANNEL_ID=C...
fly secrets set OPENAI_API_KEY=sk-...
```

Don't use `.env` in production.

### 9. Testing & Debugging

#### Enable verbose logging

Edit `.env`:
```
LOG_LEVEL=debug
```

Restart bot to see detailed logs.

#### Test message ingestion

Send a test message in your Slack channel.

Console should show:
```
📝 Saved message from user U01...
```

#### Test chunk creation

Have a conversation (10+ messages).

Wait 5 minutes.

Console should show:
```
📦 Created chunk 1 with 12 messages
```

#### Test LLM analysis

Generate test conversation:
```bash
node examples/generate-test-conversation.js
```

Wait 5 minutes.

Check for:
```
🧠 Judgment for chunk 1: post_worthy=true, confidence=0.92
```

#### Inspect database

```bash
node utils/inspect-db.js
```

Shows everything stored.

### 10. Performance Issues

#### Bot using too much memory

**Cause:** Large message history in memory.

**Solution:**

Add cleanup job to delete old messages.

Edit `src/database/queries.js`:
```javascript
// Delete messages older than 7 days
const sevenDaysAgo = Date.now() / 1000 - (7 * 24 * 60 * 60);
cleanupOldMessages.run(sevenDaysAgo);
```

Run this weekly.

#### Slow analysis

**Cause:** OpenAI API latency.

**Solutions:**

1. Use faster model:
   ```
   OPENAI_MODEL=gpt-3.5-turbo
   ```

2. Increase analysis interval:
   ```javascript
   const ANALYSIS_INTERVAL = 15 * 60 * 1000; // 15 minutes
   ```

### Getting More Help

**Check logs first:**
```bash
# If running with npm start
# Logs appear in console

# If running with PM2
pm2 logs crown-bot

# If running on Fly.io
fly logs
```

**Inspect database:**
```bash
node utils/inspect-db.js
```

**Check bot status:**
```
/contentbot-status
```

**Still stuck?**

1. Check SETUP.md for initial configuration
2. Check ARCHITECTURE.md for how it works
3. Review console logs for specific errors
4. Test with example conversation

**Remember:** The bot is designed to be quiet. If it's not suggesting posts, that might be correct behavior. Most conversations aren't post-worthy.
