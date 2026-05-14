import { NextResponse } from "next/server"
import { withEditorAuth } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { FieldValue } from "firebase-admin/firestore"

/**
 * DELETE /api/auth/totp/disable
 *
 * Disables TOTP for the current user. Admin users can also disable TOTP
 * for another user by passing { uid } in the body (self-service otherwise).
 */
export const DELETE = withEditorAuth(async (request, { user }) => {
  const body = await request.json().catch(() => ({}))
  const targetUid = (user.role === "admin" && (body as { uid?: string }).uid) || user.uid

  const docRef = adminDb.collection("adminUsers").doc(targetUid)
  const doc = await docRef.get()

  if (!doc.exists) {
    return NextResponse.json({ error: "User not found" }, { status: 404 })
  }

  await docRef.update({
    totpEnabled: false,
    totpSecret: FieldValue.delete(),
    totpPendingSecret: FieldValue.delete(),
    updatedAt: FieldValue.serverTimestamp(),
  })

  return NextResponse.json({ success: true })
})
