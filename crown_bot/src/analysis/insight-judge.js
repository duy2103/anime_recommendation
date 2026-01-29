/**
 * LLM Pass #1: Insight Judgment
 * Determines if a conversation chunk is post-worthy
 */

import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

const JUDGMENT_PROMPT = `You are an expert editor for startup founders who share authentic insights on LinkedIn and X (Twitter).

Your job is to determine if an internal conversation contains a genuine insight worth sharing publicly.

CRITERIA FOR POST-WORTHY CONTENT:
✓ Real learning from experience (not theory)
✓ Tactical, actionable advice
✓ Contrarian or non-obvious perspectives
✓ Honest reflection on mistakes/failures
✓ Specific decision-making processes
✓ Insights other founders/builders would find valuable

RED FLAGS (NOT post-worthy):
✗ Generic advice or platitudes
✗ Pure technical implementation details
✗ Inside jokes or casual banter
✗ Complaints without learning
✗ Content requiring too much private context
✗ Sensitive business metrics or customer info

EVALUATION RULES:
1. Be strict. When in doubt, say no.
2. Silence is better than noise.
3. The insight should stand alone without internal context.
4. It should teach, not just document.

Analyze this conversation and return ONLY valid JSON in this exact format:
{
  "post_worthy": true or false,
  "confidence": 0.0 to 1.0,
  "core_insight": "One-sentence takeaway",
  "why_it_works": "Why this would resonate publicly",
  "suggested_angle": "Lesson | Story | Contrarian take | Tactical advice | Decision framework",
  "risk_flags": ["array of: private info | metrics | names | customer details | unshipped features | none"]
}`;

export async function judgeInsight(chunk, signalContext) {
  const formattedConversation = chunk.messages
    .map((m, idx) => `[Speaker ${idx % 2 === 0 ? 'A' : 'B'}]: ${m.text}`)
    .join('\n\n');
  
  const contextInfo = `
CONVERSATION (${chunk.messageCount} messages, ${chunk.metadata.participantCount} participants):

${formattedConversation}

DETECTED SIGNALS:
${signalContext.signals.map(s => `• ${s.description}`).join('\n')}
`;

  try {
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
      messages: [
        { role: 'system', content: JUDGMENT_PROMPT },
        { role: 'user', content: contextInfo }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.3,
      max_tokens: 500
    });

    const result = JSON.parse(completion.choices[0].message.content);
    
    // Validate result structure
    if (!validateJudgment(result)) {
      console.error('Invalid judgment result:', result);
      return createFallbackJudgment();
    }
    
    return result;
  } catch (error) {
    console.error('Error in insight judgment:', error.message);
    return createFallbackJudgment();
  }
}

function validateJudgment(result) {
  return (
    typeof result.post_worthy === 'boolean' &&
    typeof result.confidence === 'number' &&
    result.confidence >= 0 && result.confidence <= 1 &&
    typeof result.core_insight === 'string' &&
    typeof result.why_it_works === 'string' &&
    typeof result.suggested_angle === 'string' &&
    Array.isArray(result.risk_flags)
  );
}

function createFallbackJudgment() {
  return {
    post_worthy: false,
    confidence: 0.0,
    core_insight: 'Analysis failed',
    why_it_works: 'Unable to determine',
    suggested_angle: 'Unknown',
    risk_flags: ['error']
  };
}

export function shouldDraft(judgment) {
  return judgment.post_worthy === true && judgment.confidence > 0;
}

export function isHighConfidence(judgment) {
  const threshold = parseFloat(process.env.CONFIDENCE_THRESHOLD || '0.85');
  return judgment.confidence >= threshold;
}
