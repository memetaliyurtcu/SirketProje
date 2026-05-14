import { type NextRequest, NextResponse } from "next/server"
import { withEditorAuth, withAdminAuth } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { Timestamp } from "firebase-admin/firestore"

/**
 * Admin poll management.
 *
 * GET  /api/admin/polls           — list all polls
 * POST /api/admin/polls           — create a poll
 *   Body: { question, options: string[], endsAt?, allowMultiple? }
 */

export const GET = withEditorAuth(async () => {
  const snap = await adminDb.collection("polls").orderBy("createdAt", "desc").get()

  const polls = snap.docs.map((doc) => ({
    id: doc.id,
    question: doc.data().question,
    options: doc.data().options,
    votes: doc.data().votes,
    status: doc.data().status,
    totalVotes: ((doc.data().votes as number[]) ?? []).reduce((s: number, v: number) => s + v, 0),
    createdAt: (doc.data().createdAt as Timestamp)?.toDate?.()?.toISOString() ?? null,
    endsAt: (doc.data().endsAt as Timestamp)?.toDate?.()?.toISOString() ?? null,
  }))

  return NextResponse.json({ polls })
})

export const POST = withEditorAuth(async (request: NextRequest, { user }) => {
  const body = await request.json()
  const { question, options, endsAt, allowMultiple = false } = body as {
    question?: string
    options?: string[]
    endsAt?: string
    allowMultiple?: boolean
  }

  if (!question || typeof question !== "string" || question.trim().length === 0) {
    return NextResponse.json({ error: "question is required" }, { status: 400 })
  }

  if (!Array.isArray(options) || options.length < 2 || options.length > 10) {
    return NextResponse.json({ error: "options must be an array of 2–10 strings" }, { status: 400 })
  }

  const cleanOptions = options.map((o) => String(o).trim()).filter(Boolean)
  if (cleanOptions.length < 2) {
    return NextResponse.json({ error: "At least 2 non-empty options are required" }, { status: 400 })
  }

  const ref = await adminDb.collection("polls").add({
    question: question.trim(),
    options: cleanOptions,
    votes: cleanOptions.map(() => 0),
    status: "active",
    allowMultiple,
    createdBy: user.uid,
    createdAt: Timestamp.now(),
    endsAt: endsAt ? Timestamp.fromDate(new Date(endsAt)) : null,
  })

  return NextResponse.json({ id: ref.id, success: true }, { status: 201 })
})
