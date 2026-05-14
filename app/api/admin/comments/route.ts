import { type NextRequest, NextResponse } from "next/server"
import { withEditorAuth, withAdminAuth, logAdminAction } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { Timestamp, FieldValue } from "firebase-admin/firestore"

/**
 * Editorial comments on content documents.
 *
 * Comments are stored in a `comments` subcollection under each document:
 *   {collection}/{docId}/comments/{commentId}
 *
 * Schema: { body, authorUid, authorEmail, resolved, createdAt, updatedAt }
 *
 * Usage:
 *   GET  /api/admin/comments?collection=events&docId=abc123
 *   POST /api/admin/comments          { collection, docId, body }
 */

// GET /api/admin/comments?collection=events&docId=abc123
export const GET = withEditorAuth(async (request: NextRequest) => {
  const collection = request.nextUrl.searchParams.get("collection")
  const docId = request.nextUrl.searchParams.get("docId")

  if (!collection || !docId) {
    return NextResponse.json({ error: "collection and docId are required" }, { status: 400 })
  }

  const snap = await adminDb
    .collection(collection)
    .doc(docId)
    .collection("comments")
    .orderBy("createdAt", "asc")
    .get()

  const comments = snap.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
    createdAt: (doc.data().createdAt as Timestamp)?.toDate?.()?.toISOString() ?? doc.data().createdAt,
    updatedAt: (doc.data().updatedAt as Timestamp)?.toDate?.()?.toISOString() ?? doc.data().updatedAt,
  }))

  return NextResponse.json({ comments })
})

// POST /api/admin/comments — add a comment
export const POST = withEditorAuth(async (request: NextRequest, { user }) => {
  const body = await request.json()
  const { collection, docId, text } = body as { collection?: string; docId?: string; text?: string }

  if (!collection || !docId) {
    return NextResponse.json({ error: "collection and docId are required" }, { status: 400 })
  }
  if (!text || typeof text !== "string" || text.trim().length === 0) {
    return NextResponse.json({ error: "text is required" }, { status: 400 })
  }

  // Verify parent document exists
  const parentDoc = await adminDb.collection(collection).doc(docId).get()
  if (!parentDoc.exists) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 })
  }

  // Extract @email mentions and resolve to UIDs
  const mentionedEmails = [...new Set(
    (text.match(/@([\w.+-]+@[\w.-]+\.[a-z]{2,})/gi) ?? []).map((m) => m.slice(1).toLowerCase()),
  )]
  let mentionedUids: string[] = []
  if (mentionedEmails.length > 0) {
    const adminSnap = await adminDb
      .collection("adminUsers")
      .where("email", "in", mentionedEmails.slice(0, 10))
      .get()
    mentionedUids = adminSnap.docs.map((d) => d.id)
  }

  const ref = await adminDb
    .collection(collection)
    .doc(docId)
    .collection("comments")
    .add({
      body: text.trim(),
      authorUid: user.uid,
      authorEmail: user.email,
      resolved: false,
      mentions: mentionedUids,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    })

  return NextResponse.json({ id: ref.id, success: true, mentions: mentionedUids })
})
