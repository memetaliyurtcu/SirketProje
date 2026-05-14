import { type NextRequest, NextResponse } from "next/server"
import { withEditorAuth } from "@/lib/api-guard"

const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages"

/**
 * POST /api/admin/ai/alt-text
 * Body: { imageUrl: string, context?: string }
 * Returns: { altText: string }
 *
 * Uses Claude's vision capability to generate descriptive alt text.
 * Requires ANTHROPIC_API_KEY. Returns 503 when not configured.
 */
export const POST = withEditorAuth(async (request: NextRequest) => {
  const body = await request.json()
  const { imageUrl, context } = body as { imageUrl?: string; context?: string }

  if (!imageUrl || typeof imageUrl !== "string") {
    return NextResponse.json({ error: "imageUrl is required" }, { status: 400 })
  }

  // Only accept http/https URLs
  if (!/^https?:\/\//i.test(imageUrl)) {
    return NextResponse.json({ error: "imageUrl must be an http/https URL" }, { status: 400 })
  }

  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    return NextResponse.json(
      { error: "AI alt-text generation is not configured. Set ANTHROPIC_API_KEY to enable this feature." },
      { status: 503 },
    )
  }

  const systemPrompt = "You are an accessibility specialist. Generate concise, descriptive alt text for the provided image. The alt text should be 10-125 characters, describe what is visually shown, and be appropriate for screen readers. Output only the alt text string, nothing else."

  const userContent: unknown[] = [
    { type: "image", source: { type: "url", url: imageUrl } },
    {
      type: "text",
      text: context
        ? `Generate alt text for this image. Context: ${context}`
        : "Generate alt text for this image.",
    },
  ]

  try {
    const res = await fetch(ANTHROPIC_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 256,
        system: systemPrompt,
        messages: [{ role: "user", content: userContent }],
      }),
    })

    if (!res.ok) {
      return NextResponse.json({ error: "AI request failed" }, { status: 502 })
    }

    const data = await res.json() as { content?: Array<{ type: string; text: string }> }
    const altText = data.content?.find((c) => c.type === "text")?.text?.trim() ?? ""

    return NextResponse.json({ altText })
  } catch {
    return NextResponse.json({ error: "Failed to generate alt text" }, { status: 500 })
  }
})
