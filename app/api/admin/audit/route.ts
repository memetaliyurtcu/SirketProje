import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { adminAuth } from "@/lib/admin"
import { recordAuditLog } from "@/lib/analytics-server"

export async function POST(req: NextRequest) {
  try {
    // 1. Verify Session
    const cookieStore = await cookies()
    const session = cookieStore.get("session")?.value
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const decoded = await adminAuth.verifySessionCookie(session, true)
    
    // 2. Parse Body
    const body = await req.json()
    const { action, targetType, targetId, metadata } = body

    if (!action || !targetType) {
        return NextResponse.json({ error: "Missing fields" }, { status: 400 })
    }

    // 3. Record Log
    await recordAuditLog({
        actorUid: decoded.uid,
        actorEmail: decoded.email || "unknown",
        actorRole: decoded.role || "admin",
        action,
        targetType,
        targetId: targetId || "unknown",
        metadata
    })

    return NextResponse.json({ success: true })

  } catch (error) {
    console.error("Audit Log Error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
