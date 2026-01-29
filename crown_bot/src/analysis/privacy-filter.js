/**
 * Privacy filter - redacts sensitive information
 */

const SENSITIVE_PATTERNS = [
  // Metrics and numbers
  { pattern: /\$\d+[kmb]?/gi, replacement: '$[REDACTED]' },
  { pattern: /\d+%\s*(growth|increase|decrease|conversion)/gi, replacement: '[REDACTED]% $1' },
  { pattern: /\b\d+k?\s*(users|customers|signups|revenue)/gi, replacement: '[REDACTED] $1' },
  
  // URLs (partial redaction, keep domain if public)
  { pattern: /https?:\/\/(?!twitter\.com|x\.com|linkedin\.com|github\.com)([^\s]+)/gi, replacement: '[URL]' },
  
  // Email addresses
  { pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/gi, replacement: '[EMAIL]' },
  
  // Phone numbers
  { pattern: /\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/g, replacement: '[PHONE]' },
];

// Common first names to redact
const COMMON_NAMES = [
  'john', 'jane', 'mike', 'sarah', 'david', 'emily', 'james', 'mary',
  'robert', 'jennifer', 'michael', 'lisa', 'william', 'susan', 'richard',
  'jessica', 'joseph', 'karen', 'thomas', 'nancy', 'alex', 'chris', 'sam'
];

export function redactSensitiveInfo(text, aggressiveMode = false) {
  let redacted = text;
  
  // Apply pattern-based redactions
  for (const { pattern, replacement } of SENSITIVE_PATTERNS) {
    redacted = redacted.replace(pattern, replacement);
  }
  
  // Redact potential customer/company names (capitalized words not at start of sentence)
  // More conservative unless aggressive mode
  if (aggressiveMode) {
    redacted = redactProperNouns(redacted);
  }
  
  return redacted;
}

function redactProperNouns(text) {
  // Find capitalized words that might be names/companies
  // But preserve common words like "I", "We", "The", etc.
  const safeWords = new Set([
    'i', 'we', 'the', 'a', 'an', 'this', 'that', 'these', 'those',
    'my', 'our', 'your', 'their', 'monday', 'tuesday', 'wednesday',
    'thursday', 'friday', 'saturday', 'sunday', 'january', 'february',
    'march', 'april', 'may', 'june', 'july', 'august', 'september',
    'october', 'november', 'december'
  ]);
  
  const words = text.split(/\s+/);
  const redactedWords = words.map((word, idx) => {
    // Skip first word of sentence
    if (idx === 0 || words[idx - 1].endsWith('.')) {
      return word;
    }
    
    // Check if capitalized and not in safe list
    if (/^[A-Z][a-z]+/.test(word)) {
      const lower = word.toLowerCase();
      if (!safeWords.has(lower)) {
        // Check if it's a common name
        if (COMMON_NAMES.includes(lower)) {
          return '[NAME]';
        }
        // Could be a company name if all caps or Title Case
        if (/^[A-Z][A-Z]+$/.test(word) || /^[A-Z][a-z]+[A-Z]/.test(word)) {
          return '[COMPANY]';
        }
      }
    }
    
    return word;
  });
  
  return redactedWords.join(' ');
}

export function checkForSensitiveContent(text) {
  const flags = [];
  
  // Check for metrics
  if (/\$\d+|\d+%|\d+k?\s*(users|customers|revenue)/i.test(text)) {
    flags.push('metrics');
  }
  
  // Check for customer mentions
  if (/\b(customer|client)\s+[A-Z][a-z]+/i.test(text)) {
    flags.push('customer details');
  }
  
  // Check for private URLs
  if (/https?:\/\/(?!twitter\.com|x\.com|linkedin\.com|github\.com)/i.test(text)) {
    flags.push('private info');
  }
  
  // Check for unshipped features
  if (/\b(building|shipping|launching|soon|next week|next month)\b/i.test(text)) {
    flags.push('unshipped features');
  }
  
  // Check for names (simple heuristic)
  const nameMatches = text.match(/\b[A-Z][a-z]+\s+[A-Z][a-z]+\b/g);
  if (nameMatches && nameMatches.length > 0) {
    flags.push('names');
  }
  
  return flags.length > 0 ? flags : ['none'];
}

export function sanitizeChunkBeforeAnalysis(chunk) {
  // Light sanitization before sending to LLM
  // Removes obvious identifiers but preserves conversation structure
  const sanitizedMessages = chunk.messages.map(m => ({
    ...m,
    text: redactSensitiveInfo(m.text, false)
  }));
  
  return {
    ...chunk,
    messages: sanitizedMessages
  };
}
