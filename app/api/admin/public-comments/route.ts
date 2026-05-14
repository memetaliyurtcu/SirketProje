import { type NextRequest, NextResponse } from "next/server"
import { withEditorAuth, withAdminAuth } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { Timestamp } from "firebase-admin/firestore"

/**
 * Admin moderation for public comments.
 *
 * GET  /api/admin/public-comments?collection=events&docId=abc&status=pending
 * PATCH /api/admin/public-comments
 *   Body: { collection, docId, commentId, status: "approved"|"rejected" }
 * DELETE /api/admin/public-comments?collection=events&docId=abc&commentId=xyz
 */

export const GET = withEditorAuth(async (request: NextRequest) => {
  const collection = request.nextUrl.searchParams.get("collection")
  const docId = request.nextUrl.searchParams.get("docId")
  const status = request.nextUrl.searchParams.get("status") ?? "pending"

  if (!collection || !docId) {
    return NextResponse.json({ error: "collection and docId are required" }, { status: 400 })
  }

  const snap = await adminDb
    .collection(collection)
    .doc(docId)
    .collection("publicComments")
    .where("status", "==", status)
    .orderBy("createdAt", "asc")
    .get()

  const comments = snap.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
    createdAt: (doc.data().createdAt as Timestamp)?.toDate?.()?.toISOString() ?? null,
  }))

  return NextResponse.json({ comments })
})

export const PATCH = withEditorAuth(async (request: NextRequest) => {
  const body = await request.json()
  const { collection, docId, commentId, status } = body as {
    collection?: string
    docId?: string
    commentId?: string
    status?: string
  }

  if (!collection || !docId || !commentId) {
    return NextResponse.json({ error: "collection, docId, and commentId are required" }, { status: 400 })
  }

  if (status !== "approved" && status !== "rejected") {
    return NextResponse.json({ error: 'status must be "approved" or "rejected"' }, { status: 400 })
  }

  const ref = adminDb.collection(collection).doc(docId).collection("publicComments").doc(commentId)
  const existing = await ref.get()

  if (!existing.exists) {
    return NextResponse.json({ error: "Comment not found" }, { status: 404 })
  }

  await ref.update({ status, moderatedAt: Timestamp.now() })
  return NextResponse.json({ success: true })
})

export const DELETE = withAdminAuth(async (request: NextRequest) => {
  const collection = request.nextUrl.searchParams.get("collection")
  const docId = request.nextUrl.searchParams.get("docId")
  const commentId = request.nextUrl.searchParams.get("commentId")

  if (!collection || !docId || !commentId) {
    return NextResponse.json({ error: "collection, docId, and commentId are required" }, { status: 400 })
  }

  const ref = adminDb.collection(collection).doc(docId).collection("publicComments").doc(commentId)
  const existing = await ref.get()

  if (!existing.exists) {
    return NextResponse.json({ error: "Comment not found" }, { status: 404 })
  }

  await ref.delete()
  return NextResponse.json({ success: true })
})
