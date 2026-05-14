import { NextResponse } from "next/server"
import { withEditorAuth, withAdminAuth } from "@/lib/api-guard"
import { getRevisionById, revertToRevision } from "@/lib/revision"

// GET /api/admin/revisions/[id] - Get single revision with full details
export const GET = withEditorAuth(async (request, { params }) => {
  const { id } = await params

  const revision = await getRevisionById(id)

  if (!revision) {
    return NextResponse.json({ error: "Revision not found" }, { status: 404 })
  }

  // Serialize dates
  const serialized = {
    ...revision,
    timestamp: revision.timestamp.toISOString()
  }

  return NextResponse.json({ revision: serialized })
})

// POST /api/admin/revisions/[id] - Revert to this revision (admin only)
export const POST = withAdminAuth(async (request, { params, user }) => {
  const { id } = await params
  const body = await request.json().catch(() => ({}))
  
  // Check for action type
  if (body.action !== "revert") {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 })
  }

  const result = await revertToRevision(id, user)

  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: 400 })
  }

  return NextResponse.json({ 
    success: true, 
    newRevisionId: result.newRevisionId,
    warnings: result.warnings 
  })
})
