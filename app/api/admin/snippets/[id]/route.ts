import { NextResponse } from "next/server"
import { withEditorAuth, withAdminAuth, logAdminAction } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { FieldValue } from "firebase-admin/firestore"

// GET /api/admin/snippets/[id]
export const GET = withEditorAuth(async (request, { params }) => {
  const { id } = await params
  const doc = await adminDb.collection("contentSnippets").doc(id).get()

  if (!doc.exists) {
    return NextResponse.json({ error: "Snippet not found" }, { status: 404 })
  }

  const data = doc.data()!
  return NextResponse.json({
    snippet: {
      id: doc.id,
      ...data,
      createdAt: data.createdAt?.toDate?.()?.toISOString() ?? data.createdAt,
      updatedAt: data.updatedAt?.toDate?.()?.toISOString() ?? data.updatedAt,
    },
  })
})

// PUT /api/admin/snippets/[id]
export const PUT = withEditorAuth(async (request, { params, user }) => {
  const { id } = await params
  const body = await request.json()
  const { name, description, blocks } = body as {
    name?: string
    description?: string
    blocks?: unknown[]
  }

  const docRef = adminDb.collection("contentSnippets").doc(id)
  const existing = await docRef.get()
  if (!existing.exists) {
    return NextResponse.json({ error: "Snippet not found" }, { status: 404 })
  }

  const update: Record<string, unknown> = { updatedAt: FieldValue.serverTimestamp() }
  if (name !== undefined) update.name = String(name).trim()
  if (description !== undefined) update.description = String(description).trim()
  if (Array.isArray(blocks)) update.blocks = blocks

  await docRef.update(update)
  await logAdminAction(user, "update", "contentSnippet", id, { name })

  return NextResponse.json({ success: true })
})

// DELETE /api/admin/snippets/[id]
export const DELETE = withAdminAuth(async (request, { params, user }) => {
  const { id } = await params
  const docRef = adminDb.collection("contentSnippets").doc(id)
  const existing = await docRef.get()
  if (!existing.exists) {
    return NextResponse.json({ error: "Snippet not found" }, { status: 404 })
  }

  await docRef.delete()
  await logAdminAction(user, "delete", "contentSnippet", id)

  return NextResponse.json({ success: true })
})
