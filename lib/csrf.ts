import { type NextRequest } from "next/server"
import { cookies } from "next/headers"
import crypto from "crypto"

const CSRF_COOKIE = "__csrf"
const CSRF_HEADER = "x-csrf-token"

export function generateCsrfToken(): string {
  return crypto.randomBytes(32).toString("hex")
}

export function getCsrfCookieOptions(maxAge = 5 * 24 * 60 * 60) {
  const secureCookies =
    process.env.SECURE_COOKIES !== "false" && process.env.NODE_ENV === "production"
  return {
    name: CSRF_COOKIE,
    httpOnly: false, // must be JS-readable for the double-submit pattern
    secure: secureCookies,
    sameSite: "strict" as const,
    path: "/",
    maxAge,
  }
}

/** Read the CSRF token stored in the request cookies. */
export async function getCsrfCookieValue(): Promise<string | undefined> {
  const cookieStore = await cookies()
  return cookieStore.get(CSRF_COOKIE)?.value
}

/**
 * Verify that a state-mutation request carries a valid CSRF token.
 * GET / HEAD / OPTIONS are safe methods and always pass.
 * For all other methods the request must include an `x-csrf-token` header
 * whose value matches the `__csrf` cookie (double-submit cookie pattern).
 */
export async function verifyCsrfRequest(request: NextRequest): Promise<boolean> {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return true

  const headerToken = request.headers.get(CSRF_HEADER)
  const cookieToken = await getCsrfCookieValue()

  if (!headerToken || !cookieToken) return false

  // Constant-time comparison to prevent timing attacks
  try {
    const h = Buffer.from(headerToken, "utf8")
    const c = Buffer.from(cookieToken, "utf8")
    if (h.length !== c.length) return false
    return crypto.timingSafeEqual(h, c)
  } catch {
    return false
  }
}
