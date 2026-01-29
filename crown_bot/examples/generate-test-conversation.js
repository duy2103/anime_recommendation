/**
 * Example conversation generator for testing
 * Run: node examples/generate-test-conversation.js
 */

import 'dotenv/config';
import { createSlackApp, sendMessage } from '../src/bot/slack-client.js';

const CHANNEL_ID = process.env.SLACK_CHANNEL_ID;

const EXAMPLE_CONVERSATIONS = [
  {
    title: "Pricing Strategy Discussion",
    messages: [
      "We need to talk about pricing. I'm thinking $29/month for the basic plan.",
      "That feels low. What's the reasoning?",
      "Most competitors are at $50+, so I thought we'd undercut them to get users faster.",
      "Hmm, I actually disagree. Undercutting on price can hurt us long-term.",
      "How so?",
      "We learned this with our last product. Low price attracts the wrong customers - ones who churn fast and demand the most support.",
      "That's a good point. What did you do?",
      "We raised prices by 3x and lost 60% of new signups... but our MRR went up 40% and churn dropped in half.",
      "Wow. So you're saying we should start higher?",
      "Yeah. I'd go $79 or even $99. Price is a signal of value. If we're solving a real problem, they'll pay.",
      "Okay, I'm convinced. Let's do $79 and we can always adjust down if needed.",
      "Easier to go down than up. Good call."
    ],
    delay: 15 // seconds between messages
  },
  {
    title: "Feature Prioritization",
    messages: [
      "Should we build the export feature next or focus on the mobile app?",
      "I think mobile. Everyone's been asking for it.",
      "True, but export seems easier to ship quickly.",
      "Easier doesn't mean better. We learned this the hard way - shipping small features feels productive but doesn't move the needle.",
      "Fair point. What's the real impact of mobile?",
      "Our analytics show 40% of users try to access on mobile and bounce. That's revenue we're leaving on the table.",
      "But mobile will take 2 months minimum.",
      "And export will take 2 weeks but won't change our growth rate at all. We have to pick what matters, not what's easy.",
      "You're right. Let's commit to mobile and do it properly.",
      "Exactly. Better to ship one thing that matters than ten things that don't."
    ],
    delay: 20
  }
];

async function generateTestConversation(conversationIndex = 0) {
  const app = createSlackApp();
  await app.start();
  
  const conversation = EXAMPLE_CONVERSATIONS[conversationIndex];
  
  console.log(`\n📝 Generating test conversation: "${conversation.title}"\n`);
  console.log(`This will send ${conversation.messages.length} messages to channel ${CHANNEL_ID}`);
  console.log(`With ${conversation.delay}s delay between messages\n`);
  
  let i = 1;
  for (const message of conversation.messages) {
    console.log(`[${i}/${conversation.messages.length}] Sending: ${message.substring(0, 50)}...`);
    
    await sendMessage(app, CHANNEL_ID, message);
    
    if (i < conversation.messages.length) {
      await new Promise(resolve => setTimeout(resolve, conversation.delay * 1000));
    }
    
    i++;
  }
  
  console.log(`\n✅ Test conversation complete!`);
  console.log(`\nThe bot should analyze this in ~5 minutes.`);
  console.log(`Watch the bot console for analysis output.\n`);
  
  process.exit(0);
}

// Get conversation index from command line
const index = parseInt(process.argv[2] || '0');

if (index >= EXAMPLE_CONVERSATIONS.length) {
  console.error(`Invalid conversation index. Available: 0-${EXAMPLE_CONVERSATIONS.length - 1}`);
  process.exit(1);
}

console.log('\nAvailable test conversations:');
EXAMPLE_CONVERSATIONS.forEach((conv, idx) => {
  console.log(`  ${idx}: ${conv.title}`);
});
console.log('');

generateTestConversation(index).catch(console.error);
