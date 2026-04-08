import { KnowledgeEntry } from '../types';

/**
 * Normalizes text by converting to lowercase and cleaning up punctuation.
 * Keeps it simple to ensure matches aren't missed.
 */
const normalize = (text: string): string => {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ') // Replace punctuation with spaces
    .replace(/\s+/g, ' ')     // Collapse multiple spaces
    .trim();
};

/**
 * Calculates a match score based on keyword presence.
 * Prioritizes exact phrase matches, then word-by-word inclusion.
 */
const calculateScore = (normalizedInput: string, entryKeywords: string[]): number => {
  let maxScore = 0;

  for (const keyword of entryKeywords) {
    const normKeyword = normalize(keyword);
    if (!normKeyword) continue;

    // 0. Exact Strict Match (Highest Priority)
    // If user types "hi" and keyword is "hi", score is massive.
    if (normalizedInput === normKeyword) {
      return 100;
    }

    // Count words in keyword
    const keywordWordCount = normKeyword.split(' ').length;
    const isMultiWord = keywordWordCount > 1;

    // 1. Regex Word Boundary Match (High Priority)
    // Matches "hi" in "hi there", but NOT "hi" in "hike".
    const regex = new RegExp(`\\b${normKeyword}\\b`, 'i');
    if (regex.test(normalizedInput)) {
      // Multi-word phrases get much higher scores
      // Single short words (< 5 chars) get penalized to avoid false matches
      let score = 20 + normKeyword.length;

      if (isMultiWord) {
        score += 20; // Bonus for multi-word matches (e.g., "who is your developer")
      } else if (normKeyword.length < 5) {
        // Penalize very short single words like "your", "my", "is", "hi"
        score = Math.max(5, score - 10);
      }

      if (score > maxScore) maxScore = score;
    }
    // 2. Phrase Match (Medium Priority)
    // Matches "pricing" in "what is the pricing".
    else if (normalizedInput.includes(normKeyword)) {
      const score = 10 + normKeyword.length;
      if (score > maxScore) maxScore = score;
    }
    // 3. Token Intersection (Low Priority)
    // Matches "price subscription" in "subscription price".
    else {
      const keywordTokens = normKeyword.split(' ');
      if (keywordTokens.length > 1) {
        const inputTokens = new Set(normalizedInput.split(' '));
        const allFound = keywordTokens.every(token => inputTokens.has(token));

        if (allFound) {
          const score = 5 + normKeyword.length;
          if (score > maxScore) maxScore = score;
        }
      }
    }
  }

  return maxScore;
};

export const findBestResponse = (
  userInput: string,
  knowledgeBase: KnowledgeEntry[]
): string | null => {
  const normalizedInput = normalize(userInput);
  if (!normalizedInput) return null;

  // DEBUG: Log what we're searching
  console.log('🔍 findBestResponse DEBUG:');
  console.log('  Input:', userInput);
  console.log('  Normalized:', normalizedInput);
  console.log('  Knowledge Base Size:', knowledgeBase.length);
  console.log('  Entries:', knowledgeBase.map(e => ({ topic: e.topic, keywords: e.keywords })));

  let bestScore = 0;
  let bestResponse: string | null = null;
  let bestTopic: string | null = null;

  for (const entry of knowledgeBase) {
    const score = calculateScore(normalizedInput, entry.keywords);

    console.log(`  Entry "${entry.topic}":`, {
      keywords: entry.keywords,
      score: score
    });

    // We simply take the highest scoring entry
    if (score > bestScore) {
      bestScore = score;
      bestResponse = entry.response;
      bestTopic = entry.topic;
    }
  }

  // MINIMUM THRESHOLD: Require a score of at least 10 to prevent false matches
  // This threshold is set low enough to match short keywords like "who", "your", "what"
  // but high enough to prevent random common words from triggering responses
  // Score 10+ means either:
  // - An exact match (score 100)
  // - A substantial keyword match (20+ from word boundary + length)
  // - Multiple short word matches (10-14 each)
  const MIN_SCORE_THRESHOLD = 10;

  const passed = bestScore >= MIN_SCORE_THRESHOLD;
  console.log('  Best Match:', {
    topic: bestTopic,
    score: bestScore,
    threshold: MIN_SCORE_THRESHOLD,
    result: passed ? '✅ MATCH FOUND' : '❌ BELOW THRESHOLD'
  });

  return passed ? bestResponse : null;
};

export const DEFAULT_RESPONSES = [
  "I'm not sure I understand. Can you teach me about that in the Training tab?",
  "That's outside my current knowledge. Try adding it to my database!",
  "I don't have a record for that yet. Please rephrase or update my training.",
  "My database doesn't contain a match for that query."
];

export const getRandomDefaultResponse = () => {
  return DEFAULT_RESPONSES[Math.floor(Math.random() * DEFAULT_RESPONSES.length)];
};