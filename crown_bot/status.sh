#!/bin/bash

# Crown Content Bot - Status Check Script

echo "👑 Crown Content Bot - Status Check"
echo "===================================="
echo ""

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: Run this from the crown_bot directory"
    exit 1
fi

echo "📁 Project Files:"
echo "  ✓ package.json"
echo "  ✓ src/index.js"
echo "  ✓ README.md"
echo ""

# Check Node.js
echo "🔧 Environment:"
if command -v node &> /dev/null; then
    echo "  ✓ Node.js: $(node -v)"
else
    echo "  ❌ Node.js not installed"
fi
echo ""

# Check dependencies
echo "📦 Dependencies:"
if [ -d "node_modules" ]; then
    PKG_COUNT=$(ls node_modules | wc -l | tr -d ' ')
    echo "  ✓ Installed ($PKG_COUNT packages)"
else
    echo "  ❌ Not installed (run: npm install)"
fi
echo ""

# Check database
echo "🗄️  Database:"
if [ -f "data/bot.db" ]; then
    DB_SIZE=$(ls -lh data/bot.db | awk '{print $5}')
    echo "  ✓ Initialized (${DB_SIZE})"
    
    # Try to inspect it
    if command -v node &> /dev/null && [ -d "node_modules" ]; then
        echo ""
        node utils/inspect-db.js 2>/dev/null || echo "  (Database exists but couldn't read details)"
    fi
else
    echo "  ❌ Not initialized (run: npm run db:init)"
fi
echo ""

# Check .env
echo "⚙️  Configuration:"
if [ -f ".env" ]; then
    echo "  ✓ .env file exists"
    
    # Check if tokens are set (without revealing them)
    if grep -q "your-bot-token" .env 2>/dev/null; then
        echo "  ⚠️  Still has placeholder values - needs update"
    elif grep -q "SLACK_BOT_TOKEN=xoxb-" .env 2>/dev/null; then
        echo "  ✓ Slack tokens appear configured"
    else
        echo "  ⚠️  Configuration may be incomplete"
    fi
    
    if grep -q "OPENAI_API_KEY=sk-" .env 2>/dev/null; then
        echo "  ✓ OpenAI key appears configured"
    else
        echo "  ⚠️  OpenAI key may not be set"
    fi
else
    echo "  ❌ .env file missing (copy from .env.example)"
fi
echo ""

# Check if bot is running
echo "🤖 Bot Status:"
if pgrep -f "node src/index.js" > /dev/null; then
    echo "  ✓ Bot is RUNNING"
    PID=$(pgrep -f "node src/index.js")
    echo "  Process ID: $PID"
else
    echo "  ⏸️  Bot is not running"
    echo "  Start with: npm start"
fi
echo ""

# Overall status
echo "📊 Overall Status:"
ISSUES=0

[ ! -d "node_modules" ] && ((ISSUES++))
[ ! -f "data/bot.db" ] && ((ISSUES++))
[ ! -f ".env" ] && ((ISSUES++))

if [ $ISSUES -eq 0 ]; then
    echo "  ✅ Ready to run!"
    echo ""
    if ! pgrep -f "node src/index.js" > /dev/null; then
        echo "💡 Next step: npm start"
    else
        echo "💡 Bot is already running and monitoring"
    fi
elif [ $ISSUES -eq 1 ]; then
    echo "  ⚠️  Almost ready (1 issue to fix)"
elif [ $ISSUES -eq 2 ]; then
    echo "  ⚠️  Needs setup (2 issues to fix)"
else
    echo "  ❌ Needs complete setup"
    echo ""
    echo "💡 Run: ./quickstart.sh"
fi

echo ""
