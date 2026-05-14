import { type NextRequest, NextResponse } from "next/server"
import { withEditorAuth, withAdminAuth } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { Timestamp } from "firebase-admin/firestore"

/**
 * PATCH /api/admin/polls/[id]  — update status or endsAt
 * DELETE /api/admin/polls/[id] — delete poll (admin only)
 */

export const PATCH = withEditorAuth(async (request: NextRequest, { params }) => {
  const { id } = await params
  const body = await request.json()

  const ref = adminDb.collection("polls").doc(id)
  const existing = await ref.get()
  if (!existing.exists) {
    return NextResponse.json({ error: "Poll not found" }, { status: 404 })
  }

  const update: Record<string, unknown> = {}
  if (body.status === "active" || body.status === "closed" || body.status === "draft") {
    update.status = body.status
  }
  if (typeof body.endsAt === "string") {
    update.endsAt = Timestamp.fromDate(new Date(body.endsAt))
  }
  if (typeof body.question === "string" && body.question.trim()) {
    update.question = body.question.trim()
  }

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 })
  }

  await ref.update(update)
  return NextResponse.json({ success: true })
})

export const DELETE = withAdminAuth(async (_request: NextRequest, { params }) => {
  const { id } = await params
  const ref = adminDb.collection("polls").doc(id)
  const existing = await ref.get()
  if (!existing.exists) {
    return NextResponse.json({ error: "Poll not found" }, { status: 404 })
  }
  await ref.delete()
  return NextResponse.json({ success: true })
})
