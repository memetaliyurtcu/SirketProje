import { type NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { verifySessionCookie, type SessionUser } from "./session"
import { verifyCsrfRequest } from "./csrf"
import { verifyApiToken } from "./api-token"
import { rateLimit, getClientIPHash } from "./rate-limit"
import { adminDb } from "@/lib/admin"
import { Timestamp } from "firebase-admin/firestore"
import { isFeatureEnabled } from "@/modules/registry"

// 60 state-mutation requests per minute per user (editor-level)
const ADMIN_MUTATION_LIMIT = { windowMs: 60_000, maxRequests: 60 }
// 30 per minute per user (admin-only endpoints are more sensitive)
const ADMIN_STRICT_LIMIT = { windowMs: 60_000, maxRequests: 30 }

const SESSION_COOKIE_NAME = "__session"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ApiHandlerFn = (
  request: NextRequest,
  context: { params: Promise<Record<string, string>>; user: SessionUser },
) => Promise<NextResponse<any>>

/**
 * Wrapper for API routes that require editor access
 */
export function withEditorAuth(handler: ApiHandlerFn) {
  return async (request: NextRequest, context: { params: Promise<Record<string, string>> }) => {
    let user: SessionUser | null = null

    // 1. Try Bearer API token first (headless / service-account access)
    const authHeader = request.headers.get("authorization") ?? ""
    if (authHeader.startsWith("Bearer cms_")) {
      const apiToken = await verifyApiToken(authHeader.slice(7))
      if (apiToken) {
        user = {
          uid: `token:${apiToken.id}`,
          email: `api-token:${apiToken.name}`,
          role: apiToken.role,
          isActive: true,
        }
      }
    }

    // 2. Fall back to session cookie
    if (!user) {
      const cookieStore = await cookies()
      const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value
      if (sessionCookie) {
        user = await verifySessionCookie(sessionCookie)
      }
    }

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (user.role !== "admin" && user.role !== "editor") {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 })
    }

    if (!(await verifyCsrfRequest(request))) {
      return NextResponse.json({ error: "Invalid CSRF token" }, { status: 403 })
    }

    // Rate-limit state mutations; GET requests are exempt
    if (request.method !== "GET") {
      const limitKey = `admin_mutation_${user.uid}`
      const { allowed, remaining, resetTime } = rateLimit(limitKey, ADMIN_MUTATION_LIMIT)
      if (!allowed) {
        return NextResponse.json(
          { error: "Too many requests — slow down and retry shortly" },
          {
            status: 429,
            headers: {
              "Retry-After": String(Math.ceil((resetTime - Date.now()) / 1000)),
              "X-RateLimit-Remaining": "0",
            },
          }
        )
      }
      // Forward remaining count for observability (non-blocking)
      void remaining
    }

    return handler(request, { params: context.params, user })
  }
}

/**
 * Wrapper for API routes that require admin access only
 */
export function withAdminAuth(handler: ApiHandlerFn) {
  return async (request: NextRequest, context: { params: Promise<Record<string, string>> }) => {
    const cookieStore = await cookies()
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value

    if (!sessionCookie) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const user = await verifySessionCookie(sessionCookie)

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (user.role !== "admin") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 })
    }

    if (!(await verifyCsrfRequest(request))) {
      return NextResponse.json({ error: "Invalid CSRF token" }, { status: 403 })
    }

    // Stricter rate limit for admin-only endpoints
    if (request.method !== "GET") {
      const ipHash = getClientIPHash(request)
      const limitKey = `admin_strict_${user.uid}_${ipHash}`
      const { allowed, resetTime } = rateLimit(limitKey, ADMIN_STRICT_LIMIT)
      if (!allowed) {
        return NextResponse.json(
          { error: "Too many requests" },
          {
            status: 429,
            headers: { "Retry-After": String(Math.ceil((resetTime - Date.now()) / 1000)) },
          }
        )
      }
    }

    return handler(request, { params: context.params, user })
  }
}

/**
 * Log an admin action to the audit log. No-op when the `audit-log`
 * feature flag is disabled — callers can keep emitting events
 * unconditionally across profiles.
 */
export async function logAdminAction(
  user: SessionUser,
  action: string,
  targetType: string,
  targetId: string,
  metadata?: Record<string, unknown>,
) {
  if (!isFeatureEnabled("audit-log")) return
  try {
    await adminDb.collection("auditLogs").add({
      actorUid: user.uid,
      actorEmail: user.email,
      action,
      targetType,
      targetId,
      timestamp: Timestamp.now(),
      metadata: metadata || {},
    })
  } catch (error) {
    console.error("Failed to log admin action:", error)
    // Don't throw - audit log failures shouldn't break the main operation
  }
}
