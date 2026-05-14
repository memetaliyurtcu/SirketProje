import { type NextRequest, NextResponse } from "next/server"
import { adminDb } from "@/lib/admin"
import { Timestamp } from "firebase-admin/firestore"
import { rateLimit } from "@/lib/rate-limit"

/**
 * Public comments on site content (events, publications, etc.).
 * Stored in `{collection}/{docId}/publicComments`.
 * Comments require manual approval before appearing publicly.
 *
 * GET  /api/comments?collection=events&docId=abc — list approved comments
 * POST /api/comments                             — submit a new comment (pending)
 */

const ALLOWED_COLLECTIONS = ["events", "publications", "sitePages", "projectActivities"]

export async function GET(request: NextRequest) {
  const collection = request.nextUrl.searchParams.get("collection")
  const docId = request.nextUrl.searchParams.get("docId")

  if (!collection || !docId) {
    return NextResponse.json({ error: "collection and docId are required" }, { status: 400 })
  }

  if (!ALLOWED_COLLECTIONS.includes(collection)) {
    return NextResponse.json({ error: "Invalid collection" }, { status: 400 })
  }

  const snap = await adminDb
    .collection(collection)
    .doc(docId)
    .collection("publicComments")
    .where("status", "==", "approved")
    .orderBy("createdAt", "asc")
    .get()

  const comments = snap.docs.map((doc) => ({
    id: doc.id,
    body: doc.data().body as string,
    authorName: doc.data().authorName as string,
    createdAt: (doc.data().createdAt as Timestamp)?.toDate?.()?.toISOString() ?? null,
  }))

  return NextResponse.json({ comments })
}

export async function POST(request: NextRequest) {
  // Rate limit: 3 comments per 10 minutes per IP
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown"
  const limiter = rateLimit(`public-comment:${ip}`, { maxRequests: 3, windowMs: 600_000 })
  if (!limiter.allowed) {
    return NextResponse.json({ error: "Too many comments. Please wait before posting again." }, { status: 429 })
  }

  const body = await request.json().catch(() => null)
  if (!body) {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const { collection, docId, authorName, authorEmail, text } = body as {
    collection?: string
    docId?: string
    authorName?: string
    authorEmail?: string
    text?: string
  }

  if (!collection || !docId) {
    return NextResponse.json({ error: "collection and docId are required" }, { status: 400 })
  }

  if (!ALLOWED_COLLECTIONS.includes(collection)) {
    return NextResponse.json({ error: "Invalid collection" }, { status: 400 })
  }

  if (!authorName || typeof authorName !== "string" || authorName.trim().length === 0) {
    return NextResponse.json({ error: "authorName is required" }, { status: 400 })
  }

  if (!text || typeof text !== "string" || text.trim().length === 0) {
    return NextResponse.json({ error: "text is required" }, { status: 400 })
  }

  if (text.trim().length > 2000) {
    return NextResponse.json({ error: "Comment must be 2000 characters or fewer" }, { status: 400 })
  }

  // Verify parent document exists and is published
  const parentDoc = await adminDb.collection(collection).doc(docId).get()
  if (!parentDoc.exists || parentDoc.data()?.status !== "published") {
    return NextResponse.json({ error: "Document not found" }, { status: 404 })
  }

  const ref = await adminDb
    .collection(collection)
    .doc(docId)
    .collection("publicComments")
    .add({
      body: text.trim(),
      authorName: authorName.trim().slice(0, 100),
      authorEmail: typeof authorEmail === "string" ? authorEmail.trim().toLowerCase() : null,
      status: "pending",
      ipHash: Buffer.from(ip).toString("base64").slice(0, 16),
      createdAt: Timestamp.now(),
    })

  return NextResponse.json({ id: ref.id, success: true, status: "pending" }, { status: 201 })
}
