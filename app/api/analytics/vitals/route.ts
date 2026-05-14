import { type NextRequest, NextResponse } from "next/server"
import { adminDb, isAdminInitialized } from "@/lib/admin"
import { Timestamp } from "firebase-admin/firestore"
import { checkRateLimit, hashIp } from "@/lib/analytics-server"
import type { VitalEntry } from "@/lib/web-vitals"

const VALID_NAMES = new Set(["LCP", "FCP", "CLS", "TTFB", "INP"])
const VALID_RATINGS = new Set(["good", "needs-improvement", "poor"])

// POST /api/analytics/vitals — receive a web vital measurement
export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown"
    const allowed = await checkRateLimit(`vitals_${hashIp(ip)}`, 20, 60)
    if (!allowed) return NextResponse.json({ ok: false }, { status: 429 })

    const body = (await request.json()) as Partial<VitalEntry>

    if (!body.name || !VALID_NAMES.has(body.name)) {
      return NextResponse.json({ error: "Invalid name" }, { status: 400 })
    }
    if (typeof body.value !== "number" || !isFinite(body.value)) {
      return NextResponse.json({ error: "Invalid value" }, { status: 400 })
    }
    if (!body.rating || !VALID_RATINGS.has(body.rating)) {
      return NextResponse.json({ error: "Invalid rating" }, { status: 400 })
    }

    if (!isAdminInitialized()) return NextResponse.json({ ok: true })

    const today = new Date().toISOString().slice(0, 10)

    await adminDb.collection("webVitals").add({
      name: body.name,
      value: body.value,
      rating: body.rating,
      path: typeof body.path === "string" ? body.path.slice(0, 512) : "/",
      date: today,
      timestamp: Timestamp.now(),
    })

    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
