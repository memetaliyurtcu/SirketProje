import { cookies } from "next/headers"
import { adminAuth, adminDb } from "@/lib/admin"
import type { AdminUser, UserRole } from "@/lib/types"

const SESSION_COOKIE_NAME = "__session"
const SESSION_EXPIRY_DAYS = 5

export interface SessionUser {
  uid: string
  email: string
  displayName?: string
  role: UserRole
  isActive: boolean
}

/**
 * Create a session cookie from a Firebase ID token
 */
export async function createSessionCookie(idToken: string): Promise<string> {
  const expiresIn = SESSION_EXPIRY_DAYS * 24 * 60 * 60 * 1000 // 5 days in ms

  try {
    const sessionCookie = await adminAuth.createSessionCookie(idToken, { expiresIn })
    return sessionCookie
  } catch (error) {
    console.error("Error creating session cookie:", error)
    throw new Error("Failed to create session")
  }
}

/**
 * Verify a session cookie and return the user data
 */
export async function verifySessionCookie(sessionCookie: string): Promise<SessionUser | null> {
  try {
    // Verify the session cookie
    const decodedClaims = await adminAuth.verifySessionCookie(sessionCookie, true)

    // Fetch user role from Firestore
    const userDoc = await adminDb.collection("adminUsers").doc(decodedClaims.uid).get()

    if (!userDoc.exists) {
      return null
    }

    const userData = userDoc.data() as AdminUser & { isActive?: boolean }

    // Check if user is active
    if (userData.isActive === false) {
      return null
    }

    return {
      uid: decodedClaims.uid,
      email: decodedClaims.email || userData.email,
      displayName: userData.displayName,
      role: userData.role,
      isActive: userData.isActive ?? true,
    }
  } catch (error) {
    console.error("Error verifying session cookie:", error)
    return null
  }
}

/**
 * Get the current session user from cookies
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies()
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value

  if (!sessionCookie) {
    return null
  }

  return verifySessionCookie(sessionCookie)
}

/**
 * Check if current user has admin role
 */
export async function isAdminUser(): Promise<boolean> {
  const user = await getSessionUser()
  return user?.role === "admin"
}

/**
 * Check if current user has editor role (includes admin)
 */
export async function isEditorUser(): Promise<boolean> {
  const user = await getSessionUser()
  return user?.role === "admin" || user?.role === "editor"
}

/**
 * Get session cookie configuration
 */
export function getSessionCookieOptions(maxAge: number = SESSION_EXPIRY_DAYS * 24 * 60 * 60) {
  // Allow overriding secure cookie via environment variable
  // Set SECURE_COOKIES=false if running on HTTP (non-HTTPS)
  const secureCookies = process.env.SECURE_COOKIES !== "false" && process.env.NODE_ENV === "production"
  
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    secure: secureCookies,
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  }
}
