import { type NextRequest, NextResponse } from "next/server"
import { withEditorAuth } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { verifyTotp } from "@/lib/totp"
import { FieldValue } from "firebase-admin/firestore"

/**
 * POST /api/auth/totp/verify
 * Body: { code: string }
 *
 * Two modes:
 *  - If user has a totpPendingSecret: verifies the code against the pending
 *    secret and activates TOTP (stores secret, sets totpEnabled: true)
 *  - If user has totpEnabled: verifies the code against the active secret
 *    (used during the second-factor login step)
 */
export const POST = withEditorAuth(async (request: NextRequest, { user }) => {
  const { code } = (await request.json()) as { code?: string }

  if (!code || typeof code !== "string") {
    return NextResponse.json({ error: "code is required" }, { status: 400 })
  }

  const docRef = adminDb.collection("adminUsers").doc(user.uid)
  const doc = await docRef.get()

  if (!doc.exists) {
    return NextResponse.json({ error: "User not found" }, { status: 404 })
  }

  const data = doc.data()!
  const pendingSecret = data.totpPendingSecret as string | undefined
  const activeSecret = data.totpSecret as string | undefined

  const secretToVerify = pendingSecret ?? activeSecret

  if (!secretToVerify) {
    return NextResponse.json({ error: "TOTP is not set up for this account" }, { status: 400 })
  }

  const valid = verifyTotp(secretToVerify, code)

  if (!valid) {
    return NextResponse.json({ error: "Invalid TOTP code" }, { status: 401 })
  }

  if (pendingSecret && !data.totpEnabled) {
    // Activate TOTP
    await docRef.update({
      totpSecret: pendingSecret,
      totpEnabled: true,
      totpPendingSecret: FieldValue.delete(),
      totpActivatedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
    return NextResponse.json({ success: true, activated: true })
  }

  return NextResponse.json({ success: true, activated: false })
})
