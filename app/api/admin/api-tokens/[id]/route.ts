import { NextResponse } from "next/server"
import { withAdminAuth } from "@/lib/api-guard"
import { revokeApiToken } from "@/lib/api-token"

// DELETE /api/admin/api-tokens/[id] — revoke a token (admin only)
export const DELETE = withAdminAuth(async (request, { params }) => {
  const { id } = await params
  await revokeApiToken(id)
  return NextResponse.json({ success: true })
})
