import { type NextRequest, NextResponse } from "next/server"
import { withEditorAuth, withAdminAuth, logAdminAction } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { FieldValue, Timestamp } from "firebase-admin/firestore"

/**
 * Tag manager API.
 *
 * Tags belong to categories (e.g. "event-category", "publication-type").
 * Each tag document: { name, category, color?, usageCount, createdAt, updatedAt }
 * Collection: "tags"
 */

// GET /api/admin/tags?category=event-category
export const GET = withEditorAuth(async (request: NextRequest) => {
  const category = request.nextUrl.searchParams.get("category")

  let query = adminDb.collection("tags").orderBy("name", "asc")
  if (category) {
    query = adminDb.collection("tags").where("category", "==", category).orderBy("name", "asc")
  }

  const snap = await query.get()
  const tags = snap.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
    createdAt: (doc.data().createdAt as { toDate?: () => Date })?.toDate?.()?.toISOString() ?? doc.data().createdAt,
    updatedAt: (doc.data().updatedAt as { toDate?: () => Date })?.toDate?.()?.toISOString() ?? doc.data().updatedAt,
  }))

  return NextResponse.json({ tags })
})

// POST /api/admin/tags — create a tag
// Body: { name, category, color? }
export const POST = withEditorAuth(async (request: NextRequest, { user }) => {
  const body = await request.json()
  const { name, category, color } = body as { name?: string; category?: string; color?: string }

  if (!name || typeof name !== "string" || name.trim().length === 0) {
    return NextResponse.json({ error: "name is required" }, { status: 400 })
  }

  if (!category || typeof category !== "string" || category.trim().length === 0) {
    return NextResponse.json({ error: "category is required" }, { status: 400 })
  }

  // Prevent duplicates in same category
  const existing = await adminDb
    .collection("tags")
    .where("name", "==", name.trim())
    .where("category", "==", category.trim())
    .limit(1)
    .get()

  if (!existing.empty) {
    return NextResponse.json({ error: "A tag with this name already exists in this category" }, { status: 409 })
  }

  const docRef = await adminDb.collection("tags").add({
    name: name.trim(),
    category: category.trim(),
    color: color ?? null,
    usageCount: 0,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  })

  await logAdminAction(user, "create", "tag", docRef.id, { name, category })
  return NextResponse.json({ id: docRef.id, success: true })
})
