/**
 * Auto-tagging via lightweight keyword extraction.
 *
 * Uses term-frequency analysis with a stop-word filter to surface the most
 * significant words in a piece of text. Returns a ranked list of candidate
 * tags suitable for editor review before saving.
 */

const STOP_WORDS = new Set([
  "a","an","the","and","or","but","in","on","at","to","for","of","with","by","from","as","is","was",
  "are","were","be","been","being","have","has","had","do","does","did","will","would","could","should",
  "may","might","shall","can","need","ought","this","that","these","those","i","we","you","he","she","it",
  "they","me","us","him","her","them","my","our","your","his","its","their","mine","ours","yours","hers",
  "theirs","what","which","who","whom","when","where","why","how","all","both","each","every","few",
  "more","most","other","some","such","no","not","only","own","same","so","than","too","very","just",
  "into","about","above","after","also","during","before","between","through","while","under","over",
  "new","one","two","first","last","many","much","more","even","also","back","any","well","get","been",
  "their","there","here","now","then","up","out","if","about","who","which","make","like","time","year",
  "use","way","day","may","still","think","go","take","come","work","say","know","see","look","want",
])

const MIN_WORD_LENGTH = 4
const MAX_TAGS = 10

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= MIN_WORD_LENGTH && !STOP_WORDS.has(w) && !/^\d+$/.test(w))
}

/**
 * Extract up to `maxTags` keyword candidates from the combined text.
 * Returns terms sorted by frequency descending.
 */
export function extractTags(texts: string[], maxTags = MAX_TAGS): string[] {
  const freq = new Map<string, number>()

  for (const text of texts) {
    for (const token of tokenize(text)) {
      freq.set(token, (freq.get(token) ?? 0) + 1)
    }
  }

  return Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxTags)
    .map(([word]) => word)
}
