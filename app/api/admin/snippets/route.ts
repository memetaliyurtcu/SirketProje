import { NextResponse } from "next/server"
import { withEditorAuth, withAdminAuth, logAdminAction } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { FieldValue, Timestamp } from "firebase-admin/firestore"

/**
 * Reusable block snippets — saved ContentBlock[] arrays that editors can
 * insert into pages or activities without rebuilding from scratch.
 *
 * Collection: contentSnippets
 * Schema: { name, description, blocks, createdBy, createdAt, updatedAt }
 */

// GET /api/admin/snippets — list all snippets
export const GET = withEditorAuth(async () => {
  const snap = await adminDb.collection("contentSnippets").orderBy("createdAt", "desc").get()

  const snippets = snap.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
    createdAt: (doc.data().createdAt as { toDate?: () => Date })?.toDate?.()?.toISOString() ?? doc.data().createdAt,
    updatedAt: (doc.data().updatedAt as { toDate?: () => Date })?.toDate?.()?.toISOString() ?? doc.data().updatedAt,
  }))

  return NextResponse.json({ snippets })
})

// POST /api/admin/snippets — create a snippet
export const POST = withEditorAuth(async (request, { user }) => {
  const body = await request.json()
  const { name, description, blocks } = body as {
    name?: string
    description?: string
    blocks?: unknown[]
  }

  if (!name || typeof name !== "string" || name.trim().length === 0) {
    return NextResponse.json({ error: "name is required" }, { status: 400 })
  }

  if (!Array.isArray(blocks)) {
    return NextResponse.json({ error: "blocks must be an array" }, { status: 400 })
  }

  const docRef = await adminDb.collection("contentSnippets").add({
    name: name.trim(),
    description: (description ?? "").trim(),
    blocks,
    createdBy: user.uid,
    createdByEmail: user.email,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  })

  await logAdminAction(user, "create", "contentSnippet", docRef.id, { name })

  return NextResponse.json({ id: docRef.id, success: true })
})
