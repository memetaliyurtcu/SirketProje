import { NextResponse } from "next/server"
import { withEditorAuth, withAdminAuth, logAdminAction } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"

// GET /api/admin/messages/[id] - Get single message (editor+)
export const GET = withEditorAuth(async (request, { params }) => {
  const { id } = await params

  const doc = await adminDb.collection("contactMessages").doc(id).get()

  if (!doc.exists) {
    return NextResponse.json({ error: "Message not found" }, { status: 404 })
  }

  const data = doc.data()
  const message = {
    id: doc.id,
    ...data,
    createdAt: data?.createdAt?.toDate?.().toISOString() || data?.createdAt,
  }

  return NextResponse.json({ message })
})

// PUT /api/admin/messages/[id] - Mark as read/unread (editor+)
export const PUT = withEditorAuth(async (request, { params, user }) => {
  const { id } = await params
  const body = await request.json()

  await adminDb
    .collection("contactMessages")
    .doc(id)
    .update({
      read: body.read ?? true,
    })

  await logAdminAction(user, body.read ? "mark_read" : "mark_unread", "message", id)

  return NextResponse.json({ success: true })
})

// DELETE /api/admin/messages/[id] - Delete message (admin only)
export const DELETE = withAdminAuth(async (request, { params, user }) => {
  const { id } = await params

  await adminDb.collection("contactMessages").doc(id).delete()

  await logAdminAction(user, "delete", "message", id)

  return NextResponse.json({ success: true })
})
