/**
 * GET /api/preview?redirect=/en/events/my-event
 *
 * Activates preview mode for the current session. The admin must be authenticated.
 * Sets a `__preview` cookie and redirects to the given path so draft content
 * becomes visible on the public site.
 */
import { type NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { getPreviewUser, generatePreviewToken, PREVIEW_COOKIE, getPreviewCookieOptions } from "@/lib/preview"

export async function GET(request: NextRequest) {
  const user = await getPreviewUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized — must be logged in as admin/editor" }, { status: 401 })
  }

  const { searchParams } = request.nextUrl
  const redirect = searchParams.get("redirect")

  // Validate redirect target is a relative path (no open-redirect)
  let redirectPath = "/"
  if (redirect) {
    try {
      const decoded = decodeURIComponent(redirect)
      if (decoded.startsWith("/") && !decoded.startsWith("//") && !decoded.startsWith("/\\")) {
        redirectPath = decoded
      }
    } catch {
      // ignore malformed URIs
    }
  }

  const token = generatePreviewToken(user.uid)
  const cookieOptions = getPreviewCookieOptions()

  const cookieStore = await cookies()
  cookieStore.set(PREVIEW_COOKIE, token, cookieOptions)

  return NextResponse.redirect(new URL(redirectPath, request.url))
}
