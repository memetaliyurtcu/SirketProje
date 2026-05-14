import { type NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { createSessionCookie, verifySessionCookie, getSessionCookieOptions } from "@/lib/session"
import { generateCsrfToken, getCsrfCookieOptions } from "@/lib/csrf"
import { adminDb } from "@/lib/admin"
import { recordSystemLog } from "@/lib/analytics-server"
import { Timestamp } from "firebase-admin/firestore"

const SESSION_COOKIE_NAME = "__session"

/**
 * POST /api/auth/session - Create a new session cookie
 */
export async function POST(request: NextRequest) {
  try {
    // Safe JSON parsing
    let idToken;
    try {
      const body = await request.json();
      idToken = body.idToken;
    } catch (e) {
      return NextResponse.json({ error: "Invalid JSON or empty body" }, { status: 400 });
    }

    if (!idToken) {
      return NextResponse.json({ error: "ID token is required" }, { status: 400 })
    }

    // Create session cookie using Firebase Admin SDK
    const sessionCookie = await createSessionCookie(idToken)

    // Verify the session and get user data
    const user = await verifySessionCookie(sessionCookie)

    if (!user) {
      return NextResponse.json({ error: "User not authorized for admin access" }, { status: 403 })
    }

    // Log the login
    await adminDb.collection("auditLogs").add({
      actorUid: user.uid,
      actorEmail: user.email,
      action: "login",
      targetType: "auth",
      targetId: user.uid,
      timestamp: Timestamp.now(),
      metadata: {
        ip: request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown",
        userAgent: request.headers.get("user-agent") || "unknown",
      },
    })

    // Set the session cookie
    const cookieStore = await cookies()
    const cookieOptions = getSessionCookieOptions()

    cookieStore.set(SESSION_COOKIE_NAME, sessionCookie, {
      httpOnly: cookieOptions.httpOnly,
      secure: cookieOptions.secure,
      sameSite: cookieOptions.sameSite,
      path: cookieOptions.path,
      maxAge: cookieOptions.maxAge,
    })

    // Issue a CSRF token alongside the session (double-submit cookie pattern)
    const csrfToken = generateCsrfToken()
    const csrfOptions = getCsrfCookieOptions(cookieOptions.maxAge)
    cookieStore.set(csrfOptions.name, csrfToken, {
      httpOnly: csrfOptions.httpOnly,
      secure: csrfOptions.secure,
      sameSite: csrfOptions.sameSite,
      path: csrfOptions.path,
      maxAge: csrfOptions.maxAge,
    })

    return NextResponse.json({
      success: true,
      user: {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        role: user.role,
      },
    })
  } catch (error) {
    console.error("Session creation error:", error)
    await recordSystemLog({
      level: "error",
      source: "api/auth/session",
      message: error instanceof Error ? error.message : "Unknown session creation error",
      context: { error: String(error) }
    })
    return NextResponse.json({ error: "Failed to create session" }, { status: 500 })
  }
}

/**
 * GET /api/auth/session - Get current session user
 */
export async function GET() {
  try {
    const cookieStore = await cookies()
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value

    if (!sessionCookie) {
      return NextResponse.json({ user: null })
    }

    const user = await verifySessionCookie(sessionCookie)

    if (!user) {
      return NextResponse.json({ user: null })
    }

    return NextResponse.json({
      user: {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        role: user.role,
      },
    })
  } catch (error) {
    console.error("Session verification error:", error)
    return NextResponse.json({ user: null })
  }
}
