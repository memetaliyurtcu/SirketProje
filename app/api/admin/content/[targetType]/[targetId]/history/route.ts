import { NextResponse } from "next/server"
import { withEditorAuth } from "@/lib/api-guard"
import { getRevisionsByTarget } from "@/lib/revision"
import type { RevisionTargetType } from "@/lib/types"

// Valid target types
const VALID_TARGET_TYPES = new Set([
  "sitePage", "projectActivity", "download", "publication", 
  "partner", "siteSetting", "event"
])

// GET /api/admin/content/[targetType]/[targetId]/history - Get revision history for specific content
export const GET = withEditorAuth(async (request, { params }) => {
  const { targetType, targetId } = await params
  const { searchParams } = new URL(request.url)
  
  const limit = searchParams.get("limit") ? parseInt(searchParams.get("limit")!, 10) : 50

  // Validate target type
  if (!VALID_TARGET_TYPES.has(targetType)) {
    return NextResponse.json({ error: "Invalid target type" }, { status: 400 })
  }

  const revisions = await getRevisionsByTarget(
    targetType as RevisionTargetType,
    targetId,
    { limit }
  )

  // Serialize dates
  const serialized = revisions.map(r => ({
    ...r,
    timestamp: r.timestamp.toISOString()
  }))

  return NextResponse.json({ revisions: serialized })
})
