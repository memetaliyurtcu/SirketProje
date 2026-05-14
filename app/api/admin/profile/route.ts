import { NextRequest, NextResponse } from "next/server"
import { withEditorAuth, logAdminAction } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { FieldValue } from "firebase-admin/firestore"

// GET /api/admin/profile - Get current user profile
export const GET = withEditorAuth(async (request, { user }) => {
  try {
    const doc = await adminDb.collection("adminUsers").doc(user.uid).get()

    if (!doc.exists) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const data = doc.data()
    return NextResponse.json({
      user: {
        uid: doc.id,
        email: data?.email || user.email,
        displayName: data?.displayName,
        role: data?.role,
        createdAt: data?.createdAt?.toDate?.()?.toISOString(),
        updatedAt: data?.updatedAt?.toDate?.()?.toISOString(),
      },
    })
  } catch (error) {
    console.error("Error fetching profile:", error)
    return NextResponse.json({ error: "Failed to fetch profile" }, { status: 500 })
  }
})

// PUT /api/admin/profile - Update current user profile
export const PUT = withEditorAuth(async (request, { user }) => {
  try {
    const body = await request.json()

    // Only allow updating certain fields
    const allowedFields = ["displayName"]
    const updateData: Record<string, unknown> = {
      updatedAt: FieldValue.serverTimestamp(),
    }

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updateData[field] = body[field]
      }
    }

    const docRef = adminDb.collection("adminUsers").doc(user.uid)
    await docRef.update(updateData)

    // Audit log
    await logAdminAction(user, "update", "profile", user.uid, {
      changedFields: Object.keys(updateData).filter((k) => k !== "updatedAt"),
    })

    // Return updated profile
    const updatedDoc = await docRef.get()
    const data = updatedDoc.data()

    return NextResponse.json({
      user: {
        uid: updatedDoc.id,
        email: data?.email || user.email,
        displayName: data?.displayName,
        role: data?.role,
        createdAt: data?.createdAt?.toDate?.()?.toISOString(),
        updatedAt: data?.updatedAt?.toDate?.()?.toISOString(),
      },
    })
  } catch (error) {
    console.error("Error updating profile:", error)
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 })
  }
})
