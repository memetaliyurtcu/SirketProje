import { type NextRequest, NextResponse } from "next/server"
import { withEditorAuth, withAdminAuth } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { FieldValue } from "firebase-admin/firestore"

// PATCH /api/admin/comments/[id]?collection=events&docId=abc123
// Body: { resolved?: boolean, text?: string }
export const PATCH = withEditorAuth(async (request: NextRequest, { params, user }) => {
  const { id } = await params
  const collection = request.nextUrl.searchParams.get("collection")
  const docId = request.nextUrl.searchParams.get("docId")

  if (!collection || !docId) {
    return NextResponse.json({ error: "collection and docId are required" }, { status: 400 })
  }

  const body = await request.json()
  const ref = adminDb.collection(collection).doc(docId).collection("comments").doc(id)
  const existing = await ref.get()

  if (!existing.exists) {
    return NextResponse.json({ error: "Comment not found" }, { status: 404 })
  }

  // Only author or admin can edit
  if (existing.data()!.authorUid !== user.uid && user.role !== "admin") {
    return NextResponse.json({ error: "Cannot edit another user's comment" }, { status: 403 })
  }

  const update: Record<string, unknown> = { updatedAt: FieldValue.serverTimestamp() }
  if (typeof body.resolved === "boolean") update.resolved = body.resolved
  if (typeof body.text === "string" && body.text.trim()) update.body = body.text.trim()

  await ref.update(update)
  return NextResponse.json({ success: true })
})

// DELETE /api/admin/comments/[id]?collection=events&docId=abc123
export const DELETE = withEditorAuth(async (request: NextRequest, { params, user }) => {
  const { id } = await params
  const collection = request.nextUrl.searchParams.get("collection")
  const docId = request.nextUrl.searchParams.get("docId")

  if (!collection || !docId) {
    return NextResponse.json({ error: "collection and docId are required" }, { status: 400 })
  }

  const ref = adminDb.collection(collection).doc(docId).collection("comments").doc(id)
  const existing = await ref.get()

  if (!existing.exists) {
    return NextResponse.json({ error: "Comment not found" }, { status: 404 })
  }

  if (existing.data()!.authorUid !== user.uid && user.role !== "admin") {
    return NextResponse.json({ error: "Cannot delete another user's comment" }, { status: 403 })
  }

  await ref.delete()
  return NextResponse.json({ success: true })
})
