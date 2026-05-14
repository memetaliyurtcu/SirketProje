/**
 * Service-account API tokens for headless / programmatic access.
 *
 * Tokens are SHA-256-hashed before storage so the plaintext is never
 * written to Firestore. The token string itself is only visible once —
 * at creation time — and should be stored by the caller.
 *
 * Token format: cms_<32 random bytes in hex>  (e.g. cms_4a3b...)
 * Collection:   apiTokens/{tokenId}  — each doc contains { hash, name, role, isActive, ... }
 */
import crypto from "crypto"
import { adminDb } from "./admin"
import type { UserRole } from "./types"

export interface ApiToken {
  id: string
  name: string
  role: UserRole
  isActive: boolean
  createdAt: Date
  lastUsedAt?: Date
  createdByUid: string
}

export function generateApiToken(): string {
  return `cms_${crypto.randomBytes(32).toString("hex")}`
}

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex")
}

/**
 * Create a new API token. Returns the plaintext token (shown once).
 * The hash is stored in Firestore; the plaintext is never persisted.
 */
export async function createApiToken(
  name: string,
  role: UserRole,
  createdByUid: string
): Promise<{ token: string; id: string }> {
  const token = generateApiToken()
  const hash = hashToken(token)

  const docRef = await adminDb.collection("apiTokens").add({
    name,
    role,
    hash,
    isActive: true,
    createdByUid,
    createdAt: new Date(),
    lastUsedAt: null,
  })

  return { token, id: docRef.id }
}

/**
 * Verify a Bearer token from the Authorization header.
 * Returns the token document if valid, null otherwise.
 * Updates lastUsedAt asynchronously.
 */
export async function verifyApiToken(rawToken: string): Promise<ApiToken | null> {
  if (!rawToken.startsWith("cms_")) return null

  const hash = hashToken(rawToken)

  const snapshot = await adminDb
    .collection("apiTokens")
    .where("hash", "==", hash)
    .where("isActive", "==", true)
    .limit(1)
    .get()

  if (snapshot.empty) return null

  const doc = snapshot.docs[0]
  const data = doc.data()

  // Update lastUsedAt in the background
  void doc.ref.update({ lastUsedAt: new Date() })

  return {
    id: doc.id,
    name: data.name,
    role: data.role,
    isActive: true,
    createdAt: data.createdAt?.toDate?.() ?? new Date(0),
    lastUsedAt: data.lastUsedAt?.toDate?.(),
    createdByUid: data.createdByUid,
  }
}

/** Revoke (deactivate) an API token by ID. */
export async function revokeApiToken(tokenId: string): Promise<void> {
  await adminDb.collection("apiTokens").doc(tokenId).update({ isActive: false })
}
