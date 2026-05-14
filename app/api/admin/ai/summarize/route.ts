import { type NextRequest, NextResponse } from "next/server"
import { withEditorAuth } from "@/lib/api-guard"
import { callClaude } from "@/lib/ai/client"

const SYSTEM_PROMPT = `You are an editorial assistant for an Erasmus+ project website. Your task is to write a concise, professional summary of the provided content. The summary should be 2-4 sentences, written in clear English, suitable for use as an abstract or excerpt. Do not add any meta-commentary — output only the summary text.`

/**
 * POST /api/admin/ai/summarize
 * Body: { title, content, type?: "event" | "publication" | "page" }
 * Returns: { summary: string }
 *
 * Requires ANTHROPIC_API_KEY env var. Returns 503 when not configured.
 */
export const POST = withEditorAuth(async (request: NextRequest) => {
  const body = await request.json()
  const { title, content, type = "content" } = body as {
    title?: string
    content?: string
    type?: string
  }

  if (!content || typeof content !== "string" || content.trim().length === 0) {
    return NextResponse.json({ error: "content is required" }, { status: 400 })
  }

  // Strip HTML tags for cleaner input
  const plainText = content.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 4000)

  const userMessage = [
    title ? `Title: ${title}` : null,
    `Type: ${type}`,
    `Content:\n${plainText}`,
  ]
    .filter(Boolean)
    .join("\n\n")

  const summary = await callClaude(SYSTEM_PROMPT, userMessage, { maxTokens: 256 })

  if (summary === null) {
    return NextResponse.json(
      { error: "AI summarization is not configured. Set ANTHROPIC_API_KEY to enable this feature." },
      { status: 503 },
    )
  }

  return NextResponse.json({ summary: summary.trim() })
})
