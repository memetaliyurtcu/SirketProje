import { NextResponse } from "next/server"
import { withAdminAuth, logAdminAction } from "@/lib/api-guard"
import { adminDb, adminAuth } from "@/lib/admin"
import { FieldValue } from "firebase-admin/firestore"

// GET /api/admin/users/[uid] - Get single admin user (admin only)
export const GET = withAdminAuth(async (request, { params }) => {
  const { uid } = await params

  const doc = await adminDb.collection("adminUsers").doc(uid).get()

  if (!doc.exists) {
    return NextResponse.json({ error: "User not found" }, { status: 404 })
  }

  const data = doc.data()
  const adminUser = {
    uid: doc.id,
    ...data,
    createdAt: data?.createdAt?.toDate?.().toISOString() || data?.createdAt,
    updatedAt: data?.updatedAt?.toDate?.().toISOString() || data?.updatedAt,
  }

  return NextResponse.json({ user: adminUser })
})

// PUT /api/admin/users/[uid] - Update admin user (admin only)
export const PUT = withAdminAuth(async (request, { params, user }) => {
  const { uid } = await params
  const body = await request.json()

  // Prevent self-demotion from admin
  if (uid === user.uid && body.role && body.role !== "admin") {
    return NextResponse.json({ error: "Cannot demote yourself" }, { status: 400 })
  }

  // Prevent self-deactivation
  if (uid === user.uid && body.isActive === false) {
    return NextResponse.json({ error: "Cannot deactivate yourself" }, { status: 400 })
  }

  const updateData: Record<string, unknown> = {
    updatedAt: FieldValue.serverTimestamp(),
  }

  if (body.role && ["admin", "editor"].includes(body.role)) {
    updateData.role = body.role
  }

  if (typeof body.isActive === "boolean") {
    updateData.isActive = body.isActive

    // Also disable/enable Firebase Auth account
    await adminAuth.updateUser(uid, { disabled: !body.isActive })
  }

  if (body.displayName) {
    updateData.displayName = body.displayName
    await adminAuth.updateUser(uid, { displayName: body.displayName })
  }

  await adminDb.collection("adminUsers").doc(uid).update(updateData)

  await logAdminAction(user, "update", "adminUser", uid, body)

  return NextResponse.json({ success: true })
})

// DELETE /api/admin/users/[uid] - Delete admin user (admin only)
export const DELETE = withAdminAuth(async (request, { params, user }) => {
  const { uid } = await params

  // Prevent self-deletion
  if (uid === user.uid) {
    return NextResponse.json({ error: "Cannot delete yourself" }, { status: 400 })
  }

  const doc = await adminDb.collection("adminUsers").doc(uid).get()
  const userData = doc.data()

  // Delete Firebase Auth user
  try {
    await adminAuth.deleteUser(uid)
  } catch (error) {
    console.error("Error deleting Firebase Auth user:", error)
  }

  // Delete adminUsers document
  await adminDb.collection("adminUsers").doc(uid).delete()

  await logAdminAction(user, "delete", "adminUser", uid, {
    email: userData?.email,
  })

  return NextResponse.json({ success: true })
})
