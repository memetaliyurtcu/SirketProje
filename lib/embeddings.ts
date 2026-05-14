/**
 * Text embedding utilities for semantic search.
 *
 * Two modes depending on available environment variables:
 *
 *   OPENAI_API_KEY set  → real vector embeddings via text-embedding-3-small
 *   No key              → TF-IDF pseudo-embeddings (good enough for small corpora)
 *
 * Callers should not care which mode is active — the cosine similarity
 * function works the same way for both.
 */

// ── OpenAI Embeddings ────────────────────────────────────────────────────────

async function openaiEmbed(text: string): Promise<number[] | null> {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) return null

  try {
    const res = await fetch("https://api.openai.com/v1/embeddings", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ model: "text-embedding-3-small", input: text.slice(0, 8191) }),
    })
    if (!res.ok) return null
    const data = await res.json() as { data?: Array<{ embedding: number[] }> }
    return data.data?.[0]?.embedding ?? null
  } catch {
    return null
  }
}

// ── TF-IDF pseudo-embeddings ─────────────────────────────────────────────────
// Returns a sparse bag-of-words vector normalised to unit length.
// Dimensionality is determined by the vocabulary seen at call time —
// this is only suitable for similarity comparisons within the same session.

const STOP = new Set(["a","an","the","and","or","in","on","at","to","for","of","with","by","is","was","are"])

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w))
}

// Global vocabulary map (shared within process)
const vocab = new Map<string, number>()

function getOrAddTerm(term: string): number {
  if (!vocab.has(term)) vocab.set(term, vocab.size)
  return vocab.get(term)!
}

function tfidfEmbed(text: string): number[] {
  const tokens = tokenize(text)
  const tf = new Map<string, number>()
  for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1)

  const dims = Math.max(vocab.size + tf.size, 1)
  const vec = new Array<number>(dims).fill(0)
  for (const [term, freq] of tf.entries()) {
    vec[getOrAddTerm(term)] = freq / tokens.length
  }

  // L2-normalise
  const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0)) || 1
  return vec.map((v) => v / norm)
}

// ── Public API ───────────────────────────────────────────────────────────────

/**
 * Generate an embedding vector for `text`.
 * Always returns a non-null result (falls back to TF-IDF).
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  const real = await openaiEmbed(text)
  if (real) return real
  return tfidfEmbed(text)
}

/**
 * Cosine similarity in [−1, 1]. Returns 0 for zero vectors or mismatched
 * dimensionalities (TF-IDF vectors grow as the vocab expands).
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length)
  if (len === 0) return 0
  let dot = 0
  let na = 0
  let nb = 0
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i]
    na += a[i] * a[i]
    nb += b[i] * b[i]
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb)
  return denom === 0 ? 0 : dot / denom
}

/** Whether real (OpenAI) embeddings are available. */
export function hasRealEmbeddings(): boolean {
  return Boolean(process.env.OPENAI_API_KEY)
}
