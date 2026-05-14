import { type NextRequest, NextResponse } from "next/server"
import { withEditorAuth, logAdminAction } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { FieldValue, Timestamp } from "firebase-admin/firestore"
import { revalidatePath } from "next/cache"

/**
 * Editorial review workflow.
 *
 * Status transitions:
 *   submit  (editor) — sets reviewStatus: "pending"
 *   approve (admin)  — sets status: "published", reviewStatus: "approved"
 *   reject  (admin)  — sets reviewStatus: "rejected", stores reviewComment
 *
 * A `reviewLog` collection records every action for audit purposes.
 *
 * The main `status` field remains "draft" | "published" for backward
 * compatibility. `reviewStatus` is a separate field that editorial UI
 * can display to filter and prioritise content awaiting review.
 */

const SUPPORTED_COLLECTIONS = new Set([
  "events",
  "publications",
  "downloads",
  "partners",
  "projectActivities",
  "pages",
])

const COLLECTION_PATH_MAP: Record<string, string> = {
  events: "/[locale]/events",
  publications: "/[locale]/publications",
  downloads: "/[locale]/downloads",
  partners: "/[locale]/partners",
  projectActivities: "/[locale]/project-activities",
  pages: "/",
}

export const POST = withEditorAuth(async (request: NextRequest, { user }) => {
  const body = await request.json()
  const { collection, id, action, comment } = body as {
    collection: string
    id: string
    action: "submit" | "approve" | "reject"
    comment?: string
  }

  if (!collection || !SUPPORTED_COLLECTIONS.has(collection)) {
    return NextResponse.json({ error: `Unsupported collection: ${collection}` }, { status: 400 })
  }

  if (!id || typeof id !== "string") {
    return NextResponse.json({ error: "id is required" }, { status: 400 })
  }

  if (!action || !["submit", "approve", "reject"].includes(action)) {
    return NextResponse.json({ error: "action must be submit | approve | reject" }, { status: 400 })
  }

  // Approve / reject require admin
  if ((action === "approve" || action === "reject") && user.role !== "admin") {
    return NextResponse.json({ error: "Approving and rejecting requires admin role" }, { status: 403 })
  }

  const docRef = adminDb.collection(collection).doc(id)
  const doc = await docRef.get()

  if (!doc.exists) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 })
  }

  const data = doc.data()!
  const currentReviewStatus = data.reviewStatus as string | undefined

  // Guard state transitions
  if (action === "submit" && currentReviewStatus === "pending") {
    return NextResponse.json({ error: "Already pending review" }, { status: 409 })
  }
  if (action === "approve" && currentReviewStatus !== "pending") {
    return NextResponse.json({ error: "Document is not pending review" }, { status: 409 })
  }
  if (action === "reject" && currentReviewStatus !== "pending") {
    return NextResponse.json({ error: "Document is not pending review" }, { status: 409 })
  }

  // Apply transition
  const update: Record<string, unknown> = { updatedAt: FieldValue.serverTimestamp() }

  if (action === "submit") {
    update.reviewStatus = "pending"
    update.reviewSubmittedBy = user.uid
    update.reviewSubmittedAt = Timestamp.now()
  } else if (action === "approve") {
    update.status = "published"
    update.reviewStatus = "approved"
    update.reviewResolvedBy = user.uid
    update.reviewResolvedAt = Timestamp.now()
  } else {
    update.reviewStatus = "rejected"
    update.reviewComment = comment ?? ""
    update.reviewResolvedBy = user.uid
    update.reviewResolvedAt = Timestamp.now()
  }

  await docRef.update(update)

  // Record in reviewLog
  await adminDb.collection("reviewLog").add({
    collection,
    documentId: id,
    action,
    actorUid: user.uid,
    actorEmail: user.email,
    comment: comment ?? null,
    timestamp: Timestamp.now(),
  })

  await logAdminAction(user, `review_${action}`, collection, id, { comment })

  const path = COLLECTION_PATH_MAP[collection]
  if (path) revalidatePath(path, "page")

  return NextResponse.json({ success: true, action })
})
