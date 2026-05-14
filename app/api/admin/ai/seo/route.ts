import { type NextRequest, NextResponse } from "next/server"
import { withEditorAuth } from "@/lib/api-guard"
import { callClaude } from "@/lib/ai/client"

const SYSTEM_PROMPT = `You are an SEO specialist for an Erasmus+ project website. Given a piece of content, generate an SEO-optimised meta title and meta description.

Rules:
- Meta title: 50–60 characters, include the main topic and a hook. Do not add "| Site Name" suffixes.
- Meta description: 140–160 characters, compelling and descriptive, naturally includes relevant keywords.

Output ONLY valid JSON in this exact format (no extra text):
{"metaTitle": "...", "metaDescription": "..."}`

/**
 * POST /api/admin/ai/seo
 * Body: { title, content, type? }
 * Returns: { metaTitle: string, metaDescription: string }
 *
 * Requires ANTHROPIC_API_KEY env var. Returns 503 when not configured.
 */
export const POST = withEditorAuth(async (request: NextRequest) => {
  const body = await request.json()
  const { title, content, type = "page" } = body as {
    title?: string
    content?: string
    type?: string
  }

  if ((!title && !content) || (typeof title !== "string" && typeof content !== "string")) {
    return NextResponse.json({ error: "title or content is required" }, { status: 400 })
  }

  const plainContent = (content ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 2000)

  const userMessage = [
    title ? `Title: ${title}` : null,
    `Type: ${type}`,
    plainContent ? `Content excerpt:\n${plainContent}` : null,
  ]
    .filter(Boolean)
    .join("\n\n")

  const raw = await callClaude(SYSTEM_PROMPT, userMessage, { maxTokens: 256, temperature: 0.2 })

  if (raw === null) {
    return NextResponse.json(
      { error: "AI SEO suggestions are not configured. Set ANTHROPIC_API_KEY to enable this feature." },
      { status: 503 },
    )
  }

  // Parse the JSON response from Claude
  try {
    const jsonMatch = raw.match(/\{[\s\S]*\}/)
    if (!jsonMatch) throw new Error("No JSON found")
    const parsed = JSON.parse(jsonMatch[0]) as { metaTitle?: string; metaDescription?: string }

    return NextResponse.json({
      metaTitle: parsed.metaTitle ?? "",
      metaDescription: parsed.metaDescription ?? "",
    })
  } catch {
    return NextResponse.json({ error: "Failed to parse AI response", raw }, { status: 500 })
  }
})
