/**
 * Firebase Cloud Messaging (FCM) push notification helpers.
 *
 * Required env vars (server-side):
 *   FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY
 *   (same credentials already used by the Admin SDK)
 *
 * Required env var (client-side):
 *   NEXT_PUBLIC_FIREBASE_VAPID_KEY — VAPID public key from FCM settings
 *
 * Server-side: send a push to a single device token or a topic.
 * Client-side: request permission, get the token, save it to Firestore.
 */

import { getMessaging } from "firebase-admin/messaging"
import { adminDb } from "./admin"
import { Timestamp } from "firebase-admin/firestore"

// ── Server helpers ────────────────────────────────────────────────────────────

export interface PushPayload {
  title: string
  body: string
  /** Optional deep-link URL opened when the notification is tapped */
  url?: string
  /** Optional icon URL */
  icon?: string
}

/**
 * Send a push notification to a single FCM device token.
 */
export async function sendPushToToken(token: string, payload: PushPayload): Promise<boolean> {
  try {
    await getMessaging().send({
      token,
      notification: { title: payload.title, body: payload.body },
      webpush: {
        notification: { icon: payload.icon },
        fcmOptions: { link: payload.url },
      },
    })
    return true
  } catch {
    return false
  }
}

/**
 * Send a push notification to all subscribers of a Firestore-managed topic.
 * Returns { sent, failed }.
 */
export async function sendPushToSubscribers(
  topic: string,
  payload: PushPayload,
): Promise<{ sent: number; failed: number }> {
  const snap = await adminDb
    .collection("pushTokens")
    .where("topic", "==", topic)
    .where("active", "==", true)
    .get()

  let sent = 0
  let failed = 0

  await Promise.allSettled(
    snap.docs.map(async (doc) => {
      const token = doc.data().token as string
      const ok = await sendPushToToken(token, payload)
      if (ok) sent++
      else {
        failed++
        // Deactivate stale tokens
        await doc.ref.update({ active: false })
      }
    }),
  )

  return { sent, failed }
}

/**
 * Register a device FCM token in Firestore.
 * Called from the client after permission is granted.
 */
export async function registerPushToken(
  uid: string,
  token: string,
  topic = "general",
): Promise<void> {
  await adminDb.collection("pushTokens").doc(token).set({
    uid,
    token,
    topic,
    active: true,
    registeredAt: Timestamp.now(),
  })
}
