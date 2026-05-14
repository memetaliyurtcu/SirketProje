import { type NextRequest, NextResponse } from "next/server"
import { recordAnalyticsEvent, checkRateLimit, hashIp } from "@/lib/analytics-server"
import type { AnalyticsEventType } from "@/lib/types"

const ALLOWED_TYPES: AnalyticsEventType[] = [
  "page_view",
  "content_view",
  "download_click",
  "contact_submit",
]

// POST /api/analytics/track — client-side event ingestion
export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown"
    const hashedIp = hashIp(ip)

    // 30 events per minute per IP
    const allowed = await checkRateLimit(`track_${hashedIp}`, 30, 60)
    if (!allowed) {
      return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 })
    }

    const body = await req.json()
    const type: AnalyticsEventType = body.type

    if (!ALLOWED_TYPES.includes(type)) {
      return NextResponse.json({ error: "Invalid event type" }, { status: 400 })
    }

    await recordAnalyticsEvent({
      type,
      path: body.path,
      contentType: body.contentType,
      contentId: body.contentId,
      downloadId: body.downloadId,
      category: body.category,
      language: body.language,
      ipHash: hashedIp,
      sessionId: body.sessionId,
      uaFamily: req.headers.get("user-agent")?.split("/")[0] ?? undefined,
    })

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
