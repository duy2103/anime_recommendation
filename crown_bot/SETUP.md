# Setup Guide - Crown Content Bot

## Prerequisites

- Node.js 18+ installed
- Slack workspace admin access
- OpenAI API key

## Step-by-Step Setup

### 1. Create Slack App

1. Visit https://api.slack.com/apps
2. Click **"Create New App"** → **"From scratch"**
3. Name it "Crown Content Bot" and select your workspace
4. Click **"Create App"**

### 2. Configure Socket Mode

1. In the left sidebar, go to **Settings → Socket Mode**
2. Enable Socket Mode
3. Generate an app-level token:
   - Click **"Generate Token and Scopes"**
   - Name: "WebSocket Token"
   - Scope: `connections:write`
   - Copy the token (starts with `xapp-`)

### 3. Add Bot Scopes

1. Go to **OAuth & Permissions**
2. Scroll to **Bot Token Scopes**
3. Add these scopes:
   - `channels:history` - Read messages from public channels
   - `channels:read` - View basic channel info
   - `chat:write` - Send messages
   - `commands` - Add slash commands

### 4. Install App to Workspace

1. Scroll up to **OAuth Tokens for Your Workspace**
2. Click **"Install to Workspace"**
3. Authorize the app
4. Copy the **Bot User OAuth Token** (starts with `xoxb-`)

### 5. Create Slash Commands

Go to **Slash Commands** and create these:

| Command | Request URL | Description |
|---------|-------------|-------------|
| `/contentbot-pause` | (leave blank for Socket Mode) | Pause content analysis |
| `/contentbot-resume` | (leave blank) | Resume content analysis |
| `/contentbot-today` | (leave blank) | Show today's suggestions |
| `/contentbot-why` | (leave blank) | Explain last suggestion |
| `/contentbot-ignore` | (leave blank) | Ignore topics |
| `/contentbot-status` | (leave blank) | Show bot status |

**Note:** For Socket Mode, leave Request URL blank. Save each command.

### 6. Subscribe to Events

1. Go to **Event Subscriptions**
2. Enable Events
3. Subscribe to bot events:
   - `message.channels` - Listen to messages in channels

### 7. Get Channel ID

1. Open Slack
2. Go to the channel you want to monitor
3. Click the channel name at the top
4. Scroll down, copy the **Channel ID** (format: C01234567)

### 8. Configure Environment

```bash
cd crown_bot
cp .env.example .env
```

Edit `.env` with your values:

```env
# From Step 4 - Bot Token
SLACK_BOT_TOKEN=xoxb-your-token-here

# From Step 2 - App Token
SLACK_APP_TOKEN=xapp-your-token-here

# From Step 7 - Channel ID
SLACK_CHANNEL_ID=C01234567

# Your OpenAI API key
OPENAI_API_KEY=sk-your-openai-key

# Optional: Change model (default: gpt-4-turbo-preview)
OPENAI_MODEL=gpt-4-turbo-preview

# Optional: Digest time in 24h format (default: 18 = 6 PM)
DIGEST_HOUR=18
```

### 9. Install Dependencies

```bash
npm install
```

### 10. Initialize Database

```bash
npm run db:init
```

You should see:
```
✅ Database initialized successfully
📍 Database location: /path/to/crown_bot/data/bot.db
```

### 11. Start the Bot

```bash
npm start
```

You should see:
```
👑 Crown Content Bot starting...

✅ Registered slash commands
⏰ Started analysis timer (every 5 minutes)
📅 Started digest scheduler (daily at 18:00)

✅ Crown Content Bot is running!
📢 Monitoring channel: C01234567
🧠 Model: gpt-4-turbo-preview
⏰ Digest time: 18:00

💡 Remember: Silence is success.
```

## Testing

### Test Message Ingestion

1. Go to your monitored Slack channel
2. Have a conversation (at least 10+ messages back-and-forth)
3. Check the bot console - you should see messages being saved
4. Wait 5 minutes for analysis to run

### Test Commands

Try these in Slack:

```
/contentbot-status
```

Should show current status.

```
/contentbot-pause
/contentbot-resume
```

Should pause/resume analysis.

## Troubleshooting

### "Missing required environment variable"

- Double-check your `.env` file
- Make sure there are no extra spaces or quotes
- Restart the bot after editing `.env`

### "Error: An API error occurred: channel_not_found"

- Verify your `SLACK_CHANNEL_ID` is correct
- Make sure the bot is invited to the channel:
  - In Slack, type `/invite @Crown Content Bot` in the channel

### "Error: An API error occurred: not_authed"

- Your tokens might be incorrect
- Regenerate tokens in Slack app settings
- Update `.env` and restart

### No messages being analyzed

- Check if bot is paused: `/contentbot-status`
- Ensure you have enough messages (10+ in a conversation)
- Check console for analysis logs
- Messages must be from humans (bot messages are ignored)

### OpenAI API errors

- Verify your `OPENAI_API_KEY` is valid
- Check you have credits: https://platform.openai.com/usage
- Try a different model if rate limited

## Production Deployment

### Using Fly.io

```bash
# Install flyctl
curl -L https://fly.io/install.sh | sh

# Login
fly auth login

# Launch app
fly launch

# Set secrets
fly secrets set SLACK_BOT_TOKEN=xoxb-...
fly secrets set SLACK_APP_TOKEN=xapp-...
fly secrets set SLACK_CHANNEL_ID=C...
fly secrets set OPENAI_API_KEY=sk-...

# Deploy
fly deploy
```

### Using Render

1. Create new **Background Worker** on Render
2. Connect your GitHub repo
3. Set Build Command: `npm install`
4. Set Start Command: `npm start`
5. Add environment variables in dashboard
6. Deploy

### Using PM2 (VPS)

```bash
npm install -g pm2

pm2 start src/index.js --name crown-bot
pm2 save
pm2 startup
```

## Maintenance

### View Database

```bash
sqlite3 data/bot.db

# Useful queries:
SELECT COUNT(*) FROM messages;
SELECT COUNT(*) FROM insights WHERE post_worthy = 1;
SELECT * FROM insights ORDER BY created_at DESC LIMIT 5;
```

### Clear Old Data

Edit `src/database/queries.js` and add cleanup job:

```javascript
// Delete messages older than 30 days
const thirtyDaysAgo = Date.now() / 1000 - (30 * 24 * 60 * 60);
cleanupOldMessages.run(thirtyDaysAgo);
```

### Update Model

Edit `.env`:
```env
OPENAI_MODEL=gpt-4o  # or gpt-4-turbo, gpt-3.5-turbo
```

Restart the bot.
