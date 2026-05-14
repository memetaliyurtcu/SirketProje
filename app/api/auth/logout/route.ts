import { type NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { getSessionUser } from "@/lib/session"
import { adminDb } from "@/lib/admin"
import { Timestamp } from "firebase-admin/firestore"

const SESSION_COOKIE_NAME = "__session"

/**
 * POST /api/auth/logout - Clear session cookie and logout
 */
export async function POST(request: NextRequest) {
  try {
    // Get current user before clearing session
    const user = await getSessionUser()

    // Log the logout if user was authenticated
    if (user) {
      await adminDb.collection("auditLogs").add({
        actorUid: user.uid,
        actorEmail: user.email,
        action: "logout",
        targetType: "auth",
        targetId: user.uid,
        timestamp: Timestamp.now(),
        metadata: {
          ip: request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown",
        },
      })
    }

    // Clear the session and CSRF cookies
    const cookieStore = await cookies()
    cookieStore.delete(SESSION_COOKIE_NAME)
    cookieStore.delete("__csrf")

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Logout error:", error)

    // Still clear the cookies even if logging fails
    const cookieStore = await cookies()
    cookieStore.delete(SESSION_COOKIE_NAME)
    cookieStore.delete("__csrf")

    return NextResponse.json({ success: true })
  }
}
