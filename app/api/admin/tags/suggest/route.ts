import { type NextRequest, NextResponse } from "next/server"
import { withEditorAuth } from "@/lib/api-guard"
import { extractTags } from "@/lib/auto-tag"

/**
 * POST /api/admin/tags/suggest
 * Body: { texts: string[], maxTags?: number }
 *
 * Returns ranked tag candidates extracted from the provided texts.
 * The texts array typically contains [title, description, content].
 * Results are suggestions only — the editor chooses which to apply.
 */
export const POST = withEditorAuth(async (request: NextRequest) => {
  const body = await request.json()
  const texts = body.texts as unknown

  if (!Array.isArray(texts) || texts.some((t) => typeof t !== "string")) {
    return NextResponse.json({ error: "texts must be an array of strings" }, { status: 400 })
  }

  const maxTags = typeof body.maxTags === "number" ? Math.min(body.maxTags, 20) : 10
  const tags = extractTags(texts as string[], maxTags)

  return NextResponse.json({ tags })
})
