import { type NextRequest, NextResponse } from "next/server"
import { withEditorAuth } from "@/lib/api-guard"
import { callClaude } from "@/lib/ai/client"

// Supported target locales with full language names for the prompt
const LOCALE_NAMES: Record<string, string> = {
  en: "English",
  de: "German",
  tr: "Turkish",
  it: "Italian",
  fr: "French",
  es: "Spanish",
  pt: "Portuguese",
  nl: "Dutch",
  pl: "Polish",
  ro: "Romanian",
}

const SYSTEM = "You are a professional translator for an Erasmus+ project website. Translate the provided text accurately and naturally. Preserve formatting (HTML tags, placeholders like {variable}). Output only the translated text, nothing else."

/**
 * POST /api/admin/ai/translate
 * Body: { text, sourceLocale, targetLocale, context? }
 * Returns: { translation: string }
 *
 * Requires ANTHROPIC_API_KEY. Returns 503 when not configured.
 */
export const POST = withEditorAuth(async (request: NextRequest) => {
  const body = await request.json()
  const { text, sourceLocale = "en", targetLocale, context } = body as {
    text?: string
    sourceLocale?: string
    targetLocale?: string
    context?: string
  }

  if (!text || typeof text !== "string" || text.trim().length === 0) {
    return NextResponse.json({ error: "text is required" }, { status: 400 })
  }

  if (!targetLocale || typeof targetLocale !== "string") {
    return NextResponse.json({ error: "targetLocale is required" }, { status: 400 })
  }

  if (sourceLocale === targetLocale) {
    return NextResponse.json({ translation: text })
  }

  const sourceName = LOCALE_NAMES[sourceLocale] ?? sourceLocale
  const targetName = LOCALE_NAMES[targetLocale] ?? targetLocale

  const userMessage = [
    `Translate from ${sourceName} to ${targetName}.`,
    context ? `Context: ${context}` : null,
    `Text to translate:\n${text.slice(0, 4000)}`,
  ]
    .filter(Boolean)
    .join("\n\n")

  const translation = await callClaude(SYSTEM, userMessage, { maxTokens: 2048, temperature: 0.2 })

  if (translation === null) {
    return NextResponse.json(
      { error: "AI translation is not configured. Set ANTHROPIC_API_KEY to enable this feature." },
      { status: 503 },
    )
  }

  return NextResponse.json({ translation: translation.trim() })
})
