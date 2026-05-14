import { type NextRequest, NextResponse } from "next/server"
import { withEditorAuth } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { Timestamp } from "firebase-admin/firestore"
import type { FunnelDefinition, FunnelResult, FunnelStepResult } from "@/lib/funnel"

/**
 * POST /api/admin/analytics-data/funnel
 * Body: FunnelDefinition
 *
 * Queries analyticsEvents to count sessions that reached each step in order.
 * Sessions are identified by the `sessionId` field on analytics events.
 */
export const POST = withEditorAuth(async (request: NextRequest) => {
  const body = (await request.json()) as FunnelDefinition

  if (!body.steps || !Array.isArray(body.steps) || body.steps.length < 2) {
    return NextResponse.json({ error: "steps must be an array of at least 2 items" }, { status: 400 })
  }

  const days = Math.min(body.days ?? 30, 90)
  const from = new Date(Date.now() - days * 86_400_000)
  const to = new Date()

  // Load all events in the window — limited to 50k to avoid OOM
  const snap = await adminDb
    .collection("analyticsEvents")
    .where("timestamp", ">=", Timestamp.fromDate(from))
    .orderBy("timestamp", "asc")
    .limit(50_000)
    .get()

  // Index events by sessionId
  type SessionEvents = Array<{ type: string; path?: string }>
  const sessions = new Map<string, SessionEvents>()

  for (const doc of snap.docs) {
    const d = doc.data()
    const sid = (d.sessionId as string | undefined) ?? `ip:${d.ipHash ?? "unknown"}`
    if (!sessions.has(sid)) sessions.set(sid, [])
    sessions.get(sid)!.push({ type: d.type as string, path: d.path as string | undefined })
  }

  const totalSessions = sessions.size

  // For each funnel step, count sessions that reached it (in order)
  const stepCounts: number[] = []

  for (let stepIdx = 0; stepIdx < body.steps.length; stepIdx++) {
    const step = body.steps[stepIdx]
    let count = 0

    for (const events of sessions.values()) {
      // Find the first event matching this step that appears after the previous step's match
      let lastMatchIdx = stepIdx === 0 ? -1 : -2 // -2 means "hasn't passed step 0 yet"

      if (stepIdx > 0) {
        // We need this session to have matched all prior steps in order
        let cursor = 0
        let matched = true
        for (let s = 0; s < stepIdx; s++) {
          const prior = body.steps[s]
          const found = events.findIndex(
            (e, i) => i >= cursor && matchesStep(e, prior),
          )
          if (found === -1) { matched = false; break }
          cursor = found + 1
          lastMatchIdx = found
        }
        if (!matched) continue
        // Now look for this step after lastMatchIdx
        const thisFound = events.findIndex((e, i) => i > lastMatchIdx && matchesStep(e, step))
        if (thisFound !== -1) count++
      } else {
        // Step 0 — just needs to appear anywhere
        if (events.some((e) => matchesStep(e, step))) count++
      }
    }

    stepCounts.push(count)
  }

  const baseCount = stepCounts[0] ?? 0

  const steps: FunnelStepResult[] = body.steps.map((s, i) => {
    const count = stepCounts[i] ?? 0
    const prevCount = i === 0 ? count : (stepCounts[i - 1] ?? 0)
    return {
      label: s.label,
      count,
      conversionRate: baseCount > 0 ? Math.round((count / baseCount) * 10000) / 100 : 0,
      dropOff: prevCount > 0 && i > 0 ? Math.round(((prevCount - count) / prevCount) * 10000) / 100 : 0,
    }
  })

  const result: FunnelResult = {
    steps,
    totalSessions,
    period: { from: from.toISOString(), to: to.toISOString() },
  }

  return NextResponse.json(result)
})

function matchesStep(event: { type: string; path?: string }, step: { eventType?: string; path?: string }): boolean {
  if (step.eventType && event.type !== step.eventType) return false
  if (step.path && (!event.path || !event.path.startsWith(step.path))) return false
  return true
}
