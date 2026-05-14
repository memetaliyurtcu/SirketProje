/**
 * GET /api/preview/exit
 *
 * Exits preview mode by deleting the `__preview` cookie and redirecting home.
 */
import { type NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { PREVIEW_COOKIE } from "@/lib/preview"

export async function GET(request: NextRequest) {
  const cookieStore = await cookies()
  cookieStore.delete(PREVIEW_COOKIE)

  const { searchParams } = request.nextUrl
  const redirect = searchParams.get("redirect") ?? "/"

  let redirectPath = "/"
  try {
    const decoded = decodeURIComponent(redirect)
    if (decoded.startsWith("/") && !decoded.startsWith("//")) {
      redirectPath = decoded
    }
  } catch {
    // ignore
  }

  return NextResponse.redirect(new URL(redirectPath, request.url))
}
