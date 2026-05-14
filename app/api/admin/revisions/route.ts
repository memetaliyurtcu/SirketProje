import { NextResponse } from "next/server"
import { withEditorAuth } from "@/lib/api-guard"
import { listRevisions } from "@/lib/revision"
import type { RevisionTargetType, RevisionAction } from "@/lib/types"

// GET /api/admin/revisions - List revisions with filters
export const GET = withEditorAuth(async (request) => {
  const { searchParams } = new URL(request.url)
  
  const actorUid = searchParams.get("actorUid") || undefined
  const targetType = searchParams.get("targetType") as RevisionTargetType | undefined
  const action = searchParams.get("action") as RevisionAction | undefined
  const limitParam = searchParams.get("limit")
  const beforeParam = searchParams.get("before")
  const afterParam = searchParams.get("after")

  const revisions = await listRevisions({
    actorUid,
    targetType,
    action,
    limit: limitParam ? parseInt(limitParam, 10) : 50,
    before: beforeParam ? new Date(beforeParam) : undefined,
    after: afterParam ? new Date(afterParam) : undefined
  })

  // Convert dates to ISO strings for JSON response
  const serialized = revisions.map(r => ({
    ...r,
    timestamp: r.timestamp.toISOString()
  }))

  return NextResponse.json({ revisions: serialized })
})
