import { NextResponse } from "next/server"
import { withAdminAuth } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"

// GET /api/admin/audit-logs - List audit logs (admin only)
export const GET = withAdminAuth(async (request) => {
  const { searchParams } = new URL(request.url)
  const limit = Number.parseInt(searchParams.get("limit") || "50", 10)
  const targetType = searchParams.get("targetType")

  let query = adminDb.collection("auditLogs").orderBy("timestamp", "desc").limit(limit)

  if (targetType) {
    query = query.where("targetType", "==", targetType)
  }

  const snapshot = await query.get()

  const logs = snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
    timestamp: doc.data().timestamp?.toDate?.().toISOString() || doc.data().timestamp,
  }))

  return NextResponse.json({ logs })
})
