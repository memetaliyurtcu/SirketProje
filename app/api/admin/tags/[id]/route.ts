import { NextResponse } from "next/server"
import { withEditorAuth, withAdminAuth, logAdminAction } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { FieldValue } from "firebase-admin/firestore"

// PUT /api/admin/tags/[id] — rename tag or change color
export const PUT = withEditorAuth(async (request, { params, user }) => {
  const { id } = await params
  const body = await request.json()
  const { name, color } = body as { name?: string; color?: string }

  const docRef = adminDb.collection("tags").doc(id)
  const existing = await docRef.get()
  if (!existing.exists) {
    return NextResponse.json({ error: "Tag not found" }, { status: 404 })
  }

  const update: Record<string, unknown> = { updatedAt: FieldValue.serverTimestamp() }
  if (name !== undefined) update.name = String(name).trim()
  if (color !== undefined) update.color = color

  await docRef.update(update)
  await logAdminAction(user, "update", "tag", id, { name })
  return NextResponse.json({ success: true })
})

// DELETE /api/admin/tags/[id] — remove tag (admin only)
export const DELETE = withAdminAuth(async (request, { params, user }) => {
  const { id } = await params
  const docRef = adminDb.collection("tags").doc(id)
  const existing = await docRef.get()
  if (!existing.exists) {
    return NextResponse.json({ error: "Tag not found" }, { status: 404 })
  }

  await docRef.delete()
  await logAdminAction(user, "delete", "tag", id)
  return NextResponse.json({ success: true })
})
