/**
 * Pre-LLM signal detection
 * Filters noise before expensive LLM calls
 */

import { shouldAnalyzeChunk } from './chunker.js';

export function detectSignals(chunk, ignoredTopics = []) {
  // First check basic chunk qualification
  if (!shouldAnalyzeChunk(chunk, ignoredTopics)) {
    return {
      qualified: false,
      reason: 'Failed basic signal detection',
      signals: []
    };
  }
  
  const signals = [];
  const { metadata } = chunk;
  
  // Signal 1: Back-and-forth discussion
  if (metadata.hasBackAndForth) {
    signals.push({
      type: 'back_and_forth',
      strength: 'high',
      description: `${metadata.participantCount} participants, ${metadata.messageCount} messages`
    });
  }
  
  // Signal 2: Opinionated statements
  if (metadata.assertionCount >= 3) {
    signals.push({
      type: 'opinionated',
      strength: metadata.assertionCount >= 5 ? 'high' : 'medium',
      description: `${metadata.assertionCount} strong assertions`
    });
  }
  
  // Signal 3: Decision moment
  if (metadata.hasDecisionMoment) {
    signals.push({
      type: 'decision',
      strength: 'high',
      description: 'Contains decision/commitment language'
    });
  }
  
  // Signal 4: Learning/insight language
  if (metadata.hasInsightLanguage) {
    signals.push({
      type: 'insight',
      strength: 'high',
      description: 'Contains learning/realization language'
    });
  }
  
  // Signal 5: Disagreement or refinement
  if (metadata.hasDisagreement) {
    signals.push({
      type: 'disagreement',
      strength: 'medium',
      description: 'Contains contrarian or alternative views'
    });
  }
  
  // Additional analysis on content
  const contentSignals = analyzeContent(chunk);
  signals.push(...contentSignals);
  
  return {
    qualified: signals.length >= 2,
    signals,
    metadata
  };
}

function analyzeContent(chunk) {
  const signals = [];
  const fullText = chunk.messages.map(m => m.text).join(' ').toLowerCase();
  
  // Check for founder/builder topics
  const founderTopics = [
    'product', 'customer', 'user', 'growth', 'marketing', 'sales',
    'engineering', 'technical', 'startup', 'founder', 'team', 'hiring',
    'pricing', 'revenue', 'funding', 'investor', 'pitch', 'launch',
    'feature', 'bug', 'performance', 'scale', 'architecture'
  ];
  
  let topicMatches = 0;
  for (const topic of founderTopics) {
    if (fullText.includes(topic)) topicMatches++;
  }
  
  if (topicMatches >= 2) {
    signals.push({
      type: 'relevant_topic',
      strength: topicMatches >= 4 ? 'high' : 'medium',
      description: `Mentions ${topicMatches} founder-relevant topics`
    });
  }
  
  // Check for tactical advice patterns
  const tacticalPatterns = [
    /we tried .+ and (it worked|it failed|learned)/i,
    /the key is to/i,
    /don't .+ instead/i,
    /what worked for us/i,
    /our approach to/i,
    /we solved this by/i
  ];
  
  for (const pattern of tacticalPatterns) {
    if (pattern.test(fullText)) {
      signals.push({
        type: 'tactical_advice',
        strength: 'high',
        description: 'Contains actionable advice or experience'
      });
      break;
    }
  }
  
  // Check for contrarian takes
  const contrarianPatterns = [
    /everyone says .+ but/i,
    /conventional wisdom/i,
    /unpopular opinion/i,
    /contrary to/i,
    /most people think .+ but/i
  ];
  
  for (const pattern of contrarianPatterns) {
    if (pattern.test(fullText)) {
      signals.push({
        type: 'contrarian',
        strength: 'high',
        description: 'Contains contrarian perspective'
      });
      break;
    }
  }
  
  return signals;
}

export function explainSignals(signalResult) {
  if (!signalResult.qualified) {
    return signalResult.reason;
  }
  
  const explanations = signalResult.signals.map(s => 
    `• ${s.type.replace('_', ' ')}: ${s.description} (${s.strength})`
  );
  
  return `Detected ${signalResult.signals.length} signals:\n${explanations.join('\n')}`;
}
