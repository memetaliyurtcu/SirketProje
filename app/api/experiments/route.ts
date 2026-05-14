import { NextResponse } from "next/server"
import { getFeatures } from "@/lib/growthbook"
import { checkRateLimit, hashIp } from "@/lib/analytics-server"
import type { NextRequest } from "next/server"

/**
 * GET /api/experiments
 *
 * Returns the current GrowthBook feature flags for client-side consumption.
 * The response is cached for 60 seconds (matching the server-side cache).
 *
 * Public endpoint — no auth required. Rate-limited at 60/min per IP.
 */
export async function GET(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown"
  const allowed = await checkRateLimit(`experiments_${hashIp(ip)}`, 60, 60)
  if (!allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429 })

  const features = await getFeatures()

  return NextResponse.json(
    { features },
    {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=30",
      },
    },
  )
}
