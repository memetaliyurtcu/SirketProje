/**
 * POST /api/newsletter
 *
 * Subscribes an email address to the newsletter.
 * Subscribers are stored in the `newsletterSubscribers` Firestore collection.
 * Optionally forwarded to Mailchimp when MAILCHIMP_API_KEY + MAILCHIMP_LIST_ID are set.
 */
import { type NextRequest, NextResponse } from "next/server"
import { adminDb } from "@/lib/admin"
import { Timestamp } from "firebase-admin/firestore"
import { rateLimit, getClientIPHash } from "@/lib/rate-limit"
import { z } from "zod"

const SubscribeSchema = z.object({
  email: z.string().email().max(256),
  locale: z.string().max(10).optional(),
})

async function forwardToMailchimp(email: string, locale?: string): Promise<void> {
  const apiKey = process.env.MAILCHIMP_API_KEY
  const listId = process.env.MAILCHIMP_LIST_ID
  if (!apiKey || !listId) return

  // The API key suffix contains the datacenter, e.g. "abc123-us6" → "us6"
  const dc = apiKey.split("-").pop() ?? "us1"

  await fetch(`https://${dc}.api.mailchimp.com/3.0/lists/${listId}/members`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${Buffer.from(`anystring:${apiKey}`).toString("base64")}`,
    },
    body: JSON.stringify({
      email_address: email,
      status: "subscribed",
      merge_fields: locale ? { LOCALE: locale } : undefined,
    }),
  })
}

export async function POST(request: NextRequest) {
  const ipHash = getClientIPHash(request)

  // 3 signup attempts per IP per 15 minutes
  const { allowed } = rateLimit(`newsletter_${ipHash}`, { windowMs: 15 * 60 * 1000, maxRequests: 3 })
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const parsed = SubscribeSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid email address" }, { status: 400 })
  }

  const { email, locale } = parsed.data
  const normalizedEmail = email.toLowerCase().trim()

  try {
    // Upsert — idempotent if user re-subscribes
    const docRef = adminDb
      .collection("newsletterSubscribers")
      .doc(Buffer.from(normalizedEmail).toString("base64url"))

    const existing = await docRef.get()
    if (existing.exists && existing.data()?.status === "subscribed") {
      return NextResponse.json({ success: true, alreadySubscribed: true })
    }

    await docRef.set({
      email: normalizedEmail,
      locale: locale ?? "en",
      status: "subscribed",
      ipHash,
      subscribedAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    }, { merge: true })

    // Forward to Mailchimp (fire-and-forget, best-effort)
    void forwardToMailchimp(normalizedEmail, locale)

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error("Newsletter subscription error:", err)
    return NextResponse.json({ error: "Failed to subscribe — please try again" }, { status: 500 })
  }
}
