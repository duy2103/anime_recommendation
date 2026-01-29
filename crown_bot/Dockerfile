FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy source code
COPY src ./src

# Create data directory
RUN mkdir -p /app/data

# Run database init
RUN node src/database/init.js

# Start the bot
CMD ["node", "src/index.js"]
