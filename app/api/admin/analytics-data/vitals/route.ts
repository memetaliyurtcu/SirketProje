import { NextRequest, NextResponse } from "next/server"
import { withEditorAuth } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { Timestamp } from "firebase-admin/firestore"

/**
 * GET /api/admin/analytics-data/vitals?days=7
 *
 * Returns aggregated Core Web Vitals per metric:
 *   { name, p75, ratings: { good, needsImprovement, poor }, count }
 */
export const GET = withEditorAuth(async (request: NextRequest) => {
  const days = Math.min(parseInt(request.nextUrl.searchParams.get("days") ?? "7", 10), 90)
  const since = new Date(Date.now() - days * 86_400_000)

  const snap = await adminDb
    .collection("webVitals")
    .where("timestamp", ">=", Timestamp.fromDate(since))
    .orderBy("timestamp", "desc")
    .limit(10_000)
    .get()

  // Aggregate by metric name
  type Bucket = { values: number[]; good: number; ni: number; poor: number }
  const buckets: Record<string, Bucket> = {}

  for (const doc of snap.docs) {
    const d = doc.data()
    const name = d.name as string
    if (!buckets[name]) buckets[name] = { values: [], good: 0, ni: 0, poor: 0 }
    const b = buckets[name]
    b.values.push(d.value as number)
    if (d.rating === "good") b.good++
    else if (d.rating === "needs-improvement") b.ni++
    else b.poor++
  }

  const metrics = Object.entries(buckets).map(([name, b]) => {
    const sorted = [...b.values].sort((a, z) => a - z)
    const p75 = sorted[Math.floor(sorted.length * 0.75)] ?? 0
    return {
      name,
      p75: Math.round(p75 * 100) / 100,
      count: b.values.length,
      ratings: { good: b.good, needsImprovement: b.ni, poor: b.poor },
    }
  })

  return NextResponse.json({ metrics, days, since: since.toISOString() })
})
