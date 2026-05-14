import { type NextRequest, NextResponse } from "next/server"
import { adminDb } from "@/lib/admin"
import { FieldValue, Timestamp } from "firebase-admin/firestore"
import { rateLimit } from "@/lib/rate-limit"

/**
 * Public poll endpoints.
 *
 * GET  /api/polls/[id]           — get poll + current totals (no individual votes)
 * POST /api/polls/[id]           — cast a vote { optionIndex: number }
 */

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const doc = await adminDb.collection("polls").doc(id).get()

  if (!doc.exists || doc.data()?.status !== "active") {
    return NextResponse.json({ error: "Poll not found" }, { status: 404 })
  }

  const data = doc.data()!
  return NextResponse.json({
    id: doc.id,
    question: data.question as string,
    options: (data.options as string[]).map((label: string, i: number) => ({
      index: i,
      label,
      votes: (data.votes as number[])[i] ?? 0,
    })),
    totalVotes: ((data.votes as number[]) ?? []).reduce((s: number, v: number) => s + v, 0),
    endsAt: (data.endsAt as Timestamp)?.toDate?.()?.toISOString() ?? null,
    allowMultiple: data.allowMultiple ?? false,
  })
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown"
  const limiter = rateLimit(`poll-vote:${id}:${ip}`, { maxRequests: 1, windowMs: 86_400_000 })
  if (!limiter.allowed) {
    return NextResponse.json({ error: "You have already voted on this poll" }, { status: 429 })
  }

  const body = await request.json().catch(() => null)
  const optionIndex = body?.optionIndex as number | undefined

  const pollRef = adminDb.collection("polls").doc(id)
  const poll = await pollRef.get()

  if (!poll.exists || poll.data()?.status !== "active") {
    return NextResponse.json({ error: "Poll not found or closed" }, { status: 404 })
  }

  const options = poll.data()!.options as string[]
  if (typeof optionIndex !== "number" || optionIndex < 0 || optionIndex >= options.length) {
    return NextResponse.json({ error: "Invalid option" }, { status: 400 })
  }

  const endsAt = poll.data()!.endsAt as Timestamp | undefined
  if (endsAt && endsAt.toDate() < new Date()) {
    await pollRef.update({ status: "closed" })
    return NextResponse.json({ error: "Poll has ended" }, { status: 410 })
  }

  // Increment the specific option's vote count using dot-notation
  await pollRef.update({
    [`votes.${optionIndex}`]: FieldValue.increment(1),
  })

  return NextResponse.json({ success: true })
}
