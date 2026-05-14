import { NextResponse } from "next/server"
import { withAdminAuth, logAdminAction } from "@/lib/api-guard"
import { adminDb, adminAuth } from "@/lib/admin"
import { FieldValue } from "firebase-admin/firestore"

// GET /api/admin/users - List all admin users (admin only)
export const GET = withAdminAuth(async () => {
  const snapshot = await adminDb.collection("adminUsers").orderBy("createdAt", "desc").get()

  const users = snapshot.docs.map((doc) => ({
    uid: doc.id,
    ...doc.data(),
    createdAt: doc.data().createdAt?.toDate?.().toISOString() || doc.data().createdAt,
    updatedAt: doc.data().updatedAt?.toDate?.().toISOString() || doc.data().updatedAt,
  }))

  return NextResponse.json({ users })
})

// POST /api/admin/users - Create new admin user (admin only)
export const POST = withAdminAuth(async (request, { user }) => {
  const body = await request.json()
  const { email, password, displayName, role } = body

  if (!email || !password) {
    return NextResponse.json({ error: "Email and password are required" }, { status: 400 })
  }

  if (!["admin", "editor"].includes(role)) {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 })
  }

  try {
    // Create Firebase Auth user
    const userRecord = await adminAuth.createUser({
      email,
      password,
      displayName: displayName || email.split("@")[0],
      emailVerified: true,
    })

    // Create adminUsers document
    await adminDb
      .collection("adminUsers")
      .doc(userRecord.uid)
      .set({
        email: userRecord.email,
        displayName: userRecord.displayName || displayName,
        role,
        isActive: true,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      })

    await logAdminAction(user, "create", "adminUser", userRecord.uid, {
      email,
      role,
    })

    return NextResponse.json({
      success: true,
      uid: userRecord.uid,
    })
  } catch (error: unknown) {
    const firebaseError = error as { code?: string; message?: string }
    if (firebaseError.code === "auth/email-already-exists") {
      return NextResponse.json({ error: "Email already in use" }, { status: 400 })
    }
    console.error("Error creating user:", error)
    return NextResponse.json({ error: "Failed to create user" }, { status: 500 })
  }
})
