import { cookies } from "next/headers"
import { verifySessionCookie } from "./session"
import crypto from "crypto"

export const PREVIEW_COOKIE = "__preview"

/** Generate a short-lived preview token tied to the user session. */
export function generatePreviewToken(uid: string): string {
  const secret = process.env.SESSION_SECRET ?? "dev-secret"
  const expiry = Math.floor(Date.now() / 1000) + 3600 // 1 hour
  const payload = `${uid}:${expiry}`
  const sig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex")
    .slice(0, 16)
  return Buffer.from(`${payload}:${sig}`).toString("base64url")
}

/** Verify a preview token. Returns true if valid and not expired. */
export function verifyPreviewToken(token: string): boolean {
  try {
    const secret = process.env.SESSION_SECRET ?? "dev-secret"
    const decoded = Buffer.from(token, "base64url").toString("utf-8")
    const parts = decoded.split(":")
    if (parts.length < 3) return false
    const [uid, expiryStr, sig] = parts
    const expiry = parseInt(expiryStr, 10)
    if (isNaN(expiry) || Math.floor(Date.now() / 1000) > expiry) return false
    const payload = `${uid}:${expiryStr}`
    const expected = crypto
      .createHmac("sha256", secret)
      .update(payload)
      .digest("hex")
      .slice(0, 16)
    return crypto.timingSafeEqual(Buffer.from(sig, "hex"), Buffer.from(expected, "hex"))
  } catch {
    return false
  }
}

/** Check whether the current request is in preview mode. */
export async function isInPreviewMode(): Promise<boolean> {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get(PREVIEW_COOKIE)?.value
    if (!token) return false
    return verifyPreviewToken(token)
  } catch {
    return false
  }
}

/** Get the current session user specifically for preview auth checks. */
export async function getPreviewUser() {
  const cookieStore = await cookies()
  const sessionCookie = cookieStore.get("__session")?.value
  if (!sessionCookie) return null
  return verifySessionCookie(sessionCookie)
}

export function getPreviewCookieOptions(maxAge = 3600) {
  const secureCookies =
    process.env.SECURE_COOKIES !== "false" && process.env.NODE_ENV === "production"
  return {
    httpOnly: true,
    secure: secureCookies,
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  }
}
