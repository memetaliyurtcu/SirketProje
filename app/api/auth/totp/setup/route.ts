import { NextResponse } from "next/server"
import { withEditorAuth } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { generateTotpSecret, buildOtpAuthUri } from "@/lib/totp"
import { FieldValue } from "firebase-admin/firestore"

const QR_SIZE = 200 // pixels
const ISSUER = process.env.TOTP_ISSUER ?? "CMS Admin"

/**
 * GET /api/auth/totp/setup
 *
 * Generates a new TOTP secret for the current user and returns:
 *   - the otpauth:// URI (for rendering a QR code)
 *   - a QR code image URL (served by qrserver.com)
 *   - the plain secret (for manual entry into authenticator apps)
 *
 * The secret is stored in Firestore but NOT yet activated — the user
 * must call /api/auth/totp/verify to confirm the code before TOTP is
 * enforced on their account.
 */
export const GET = withEditorAuth(async (request, { user }) => {
  const secret = generateTotpSecret()
  const uri = buildOtpAuthUri(secret, user.email, ISSUER)

  // Store pending secret (not active until verified)
  await adminDb.collection("adminUsers").doc(user.uid).update({
    totpPendingSecret: secret,
    totpEnabled: false,
    updatedAt: FieldValue.serverTimestamp(),
  })

  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(uri)}&size=${QR_SIZE}x${QR_SIZE}&format=png`

  return NextResponse.json({ uri, qrUrl, secret })
})
