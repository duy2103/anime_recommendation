#!/bin/bash

# Crown Content Bot - Quick Start Script

set -e

echo "👑 Crown Content Bot - Quick Start"
echo "=================================="
echo ""

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    echo "   Visit: https://nodejs.org/"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js version 18+ required. You have: $(node -v)"
    exit 1
fi

echo "✓ Node.js $(node -v) detected"
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo "📝 Creating .env file from template..."
    cp .env.example .env
    echo ""
    echo "⚠️  IMPORTANT: Edit .env file with your tokens!"
    echo ""
    echo "You need:"
    echo "  1. SLACK_BOT_TOKEN (from Slack app settings)"
    echo "  2. SLACK_APP_TOKEN (from Slack Socket Mode)"
    echo "  3. SLACK_CHANNEL_ID (from your Slack channel)"
    echo "  4. OPENAI_API_KEY (from OpenAI)"
    echo ""
    echo "See SETUP.md for detailed instructions."
    echo ""
    read -p "Press Enter after you've updated .env..."
fi

# Check if tokens are set
if grep -q "your-bot-token" .env || grep -q "your-app-token" .env; then
    echo "❌ Looks like .env still has placeholder values."
    echo "   Please update .env with your actual tokens."
    exit 1
fi

echo "✓ Environment file configured"
echo ""

# Install dependencies
echo "📦 Installing dependencies..."
npm install
echo ""
echo "✓ Dependencies installed"
echo ""

# Initialize database
echo "🗄️  Initializing database..."
npm run db:init
echo ""
echo "✓ Database initialized"
echo ""

# Final checklist
echo "🎯 Pre-flight checklist:"
echo ""
echo "  ✓ Node.js 18+ installed"
echo "  ✓ Dependencies installed"
echo "  ✓ Database initialized"
echo "  ✓ Environment variables set"
echo ""
echo "⚠️  Make sure you've also:"
echo "  [ ] Created Slack app with Socket Mode"
echo "  [ ] Added bot to your target channel"
echo "  [ ] Created slash commands in Slack"
echo ""
echo "See SETUP.md for detailed Slack configuration."
echo ""

read -p "Ready to start the bot? (y/n) " -n 1 -r
echo ""

if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo ""
    echo "🚀 Starting Crown Content Bot..."
    echo ""
    npm start
else
    echo ""
    echo "No problem! When you're ready, run:"
    echo "  npm start"
    echo ""
fi
