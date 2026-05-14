/**
 * Thin wrapper for the Anthropic Messages API (no SDK, pure fetch).
 *
 * Required env: ANTHROPIC_API_KEY
 *
 * When the key is absent the function returns null and callers should
 * return a 503 / feature-unavailable response rather than throwing.
 */

const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages"
const DEFAULT_MODEL = "claude-haiku-4-5-20251001"

interface ClaudeOptions {
  model?: string
  maxTokens?: number
  temperature?: number
}

/**
 * Send a single-turn request to Claude and return the text content,
 * or null if the API key is missing or the call fails.
 */
export async function callClaude(
  systemPrompt: string,
  userMessage: string,
  options: ClaudeOptions = {},
): Promise<string | null> {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) return null

  try {
    const res = await fetch(ANTHROPIC_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: options.model ?? DEFAULT_MODEL,
        max_tokens: options.maxTokens ?? 512,
        temperature: options.temperature ?? 0.3,
        system: systemPrompt,
        messages: [{ role: "user", content: userMessage }],
      }),
    })

    if (!res.ok) return null

    const data = await res.json() as { content?: Array<{ type: string; text: string }> }
    return data.content?.find((c) => c.type === "text")?.text ?? null
  } catch {
    return null
  }
}
