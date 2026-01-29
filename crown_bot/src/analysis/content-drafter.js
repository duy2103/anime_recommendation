/**
 * LLM Pass #2: Content Drafting
 * Generates LinkedIn and X post suggestions
 */

import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

const LINKEDIN_PROMPT = `You are a professional editor helping startup founders share insights on LinkedIn.

STYLE GUIDELINES:
• Reflective and professional
• Focus on learning, process, leadership
• 5-8 sentences maximum
• Clear structure: context → insight → takeaway
• Personal but not casual
• NO emojis (unless truly natural)
• NO hashtags (unless clearly valuable)
• Write in first person plural ("we") when appropriate

RULES:
• Never mention "Slack" or "internal discussion"
• Generalize specifics that would reveal private info
• Make it valuable to other founders/builders
• Start strong - hook in first sentence
• End with clear takeaway

Write a LinkedIn post based on this insight. Return ONLY the post text, no preamble.`;

const X_PROMPT = `You are a professional editor helping startup founders share insights on X (Twitter).

STYLE GUIDELINES:
• Punchy and compressed
• Strong hook in first tweet
• Clear takeaway
• 1-3 tweets (thread if needed, but prefer single)
• Direct and authentic
• NO emojis (unless truly natural)
• NO hashtags (unless clearly valuable)

RULES:
• Never mention "Slack" or "internal discussion"
• Generalize specifics that would reveal private info
• Make it valuable to other builders
• Each tweet must work standalone
• No fluff - every word counts

Write an X post (1-3 tweets) based on this insight. If multiple tweets, separate with "---". Return ONLY the post text, no preamble.`;

export async function draftContent(chunk, judgment) {
  const formattedConversation = chunk.messages
    .map((m, idx) => `[Speaker ${idx % 2 === 0 ? 'A' : 'B'}]: ${m.text}`)
    .join('\n\n');
  
  const context = `
CORE INSIGHT: ${judgment.core_insight}

WHY IT WORKS: ${judgment.why_it_works}

SUGGESTED ANGLE: ${judgment.suggested_angle}

ORIGINAL CONVERSATION:
${formattedConversation}

RISK FLAGS TO HANDLE: ${judgment.risk_flags.join(', ')}
`;

  try {
    // Generate both drafts in parallel
    const [linkedinDraft, xDraft] = await Promise.all([
      generateLinkedInDraft(context),
      generateXDraft(context)
    ]);

    return {
      linkedin: linkedinDraft,
      x: xDraft
    };
  } catch (error) {
    console.error('Error in content drafting:', error.message);
    return {
      linkedin: 'Error generating draft',
      x: 'Error generating draft'
    };
  }
}

async function generateLinkedInDraft(context) {
  const completion = await openai.chat.completions.create({
    model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
    messages: [
      { role: 'system', content: LINKEDIN_PROMPT },
      { role: 'user', content: context }
    ],
    temperature: 0.7,
    max_tokens: 400
  });

  return completion.choices[0].message.content.trim();
}

async function generateXDraft(context) {
  const completion = await openai.chat.completions.create({
    model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
    messages: [
      { role: 'system', content: X_PROMPT },
      { role: 'user', content: context }
    ],
    temperature: 0.7,
    max_tokens: 300
  });

  return completion.choices[0].message.content.trim();
}

export function formatDraftsForSlack(drafts, judgment) {
  const blocks = [
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*📝 Post Suggestion* (Confidence: ${(judgment.confidence * 100).toFixed(0)}%)`
      }
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*Insight:* ${judgment.core_insight}\n*Angle:* ${judgment.suggested_angle}`
      }
    },
    {
      type: 'divider'
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*LinkedIn Draft:*\n${drafts.linkedin}`
      }
    },
    {
      type: 'divider'
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*X Draft:*\n${drafts.x}`
      }
    }
  ];

  // Add warning if risk flags present
  if (judgment.risk_flags && judgment.risk_flags.length > 0 && !judgment.risk_flags.includes('none')) {
    blocks.push({
      type: 'context',
      elements: [
        {
          type: 'mrkdwn',
          text: `⚠️ *Draft generated from internal discussion. Review before posting.* Risk flags: ${judgment.risk_flags.join(', ')}`
        }
      ]
    });
  } else {
    blocks.push({
      type: 'context',
      elements: [
        {
          type: 'mrkdwn',
          text: '⚠️ *Draft generated from internal discussion. Review before posting.*'
        }
      ]
    });
  }

  return { blocks };
}
