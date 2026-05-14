/**
 * Outgoing webhooks.
 *
 * Admin users configure webhook endpoints in Site Settings
 * (`siteSettings.webhooks[]`). When content is created/updated/deleted
 * call `dispatchWebhook(event, payload)` — this module fans out the POST
 * to each enabled matching endpoint asynchronously (fire-and-forget).
 *
 * Payload is signed with HMAC-SHA256 using `WEBHOOK_SECRET` so receivers
 * can verify authenticity.
 */
import crypto from "crypto"
import { adminDb } from "./admin"

export type WebhookEvent =
  | "event.created"
  | "event.updated"
  | "event.deleted"
  | "event.published"
  | "publication.created"
  | "publication.updated"
  | "publication.deleted"
  | "publication.published"
  | "partner.created"
  | "partner.updated"
  | "partner.deleted"
  | "project-activity.created"
  | "project-activity.updated"
  | "project-activity.deleted"
  | "download.created"
  | "download.updated"
  | "download.deleted"
  | "contact.submitted"
  | "page.updated"
  | "settings.updated"

export interface WebhookConfig {
  id: string
  url: string
  events: WebhookEvent[]
  enabled: boolean
  secret?: string
}

export interface WebhookDelivery {
  id?: string
  webhookId: string
  event: WebhookEvent
  url: string
  payload: Record<string, unknown>
  statusCode?: number
  success: boolean
  error?: string
  deliveredAt: Date
}

function signPayload(payload: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(payload).digest("hex")
}

async function getWebhookConfigs(): Promise<WebhookConfig[]> {
  try {
    const doc = await adminDb.collection("settings").doc("webhooks").get()
    if (!doc.exists) return []
    const data = doc.data()
    return (data?.webhooks as WebhookConfig[]) ?? []
  } catch {
    return []
  }
}

async function deliverWebhook(
  config: WebhookConfig,
  event: WebhookEvent,
  payload: Record<string, unknown>
): Promise<void> {
  const body = JSON.stringify({
    event,
    timestamp: new Date().toISOString(),
    data: payload,
  })

  const secret = config.secret ?? process.env.WEBHOOK_SECRET ?? ""
  const signature = signPayload(body, secret)

  let statusCode: number | undefined
  let success = false
  let error: string | undefined

  try {
    const response = await fetch(config.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Webhook-Event": event,
        "X-Webhook-Signature": `sha256=${signature}`,
        "X-Webhook-Timestamp": new Date().toISOString(),
      },
      body,
      signal: AbortSignal.timeout(10_000), // 10 second timeout
    })
    statusCode = response.status
    success = response.ok
    if (!response.ok) error = `HTTP ${response.status}`
  } catch (err) {
    error = err instanceof Error ? err.message : String(err)
  }

  // Log delivery result to Firestore
  try {
    await adminDb.collection("webhookDeliveries").add({
      webhookId: config.id,
      event,
      url: config.url,
      payload,
      statusCode,
      success,
      error,
      deliveredAt: new Date(),
    })
  } catch {
    // Don't let delivery log failure affect the calling code
  }
}

/**
 * Fan-out a webhook event to all enabled, matching endpoint configs.
 * Non-blocking — resolves immediately while deliveries happen in background.
 */
export function dispatchWebhook(
  event: WebhookEvent,
  payload: Record<string, unknown>
): void {
  // Run async in background — never await this in a request handler
  void (async () => {
    const configs = await getWebhookConfigs()
    const targets = configs.filter(
      (c) => c.enabled && (c.events.includes(event) || (c.events as string[]).includes("*"))
    )
    await Promise.allSettled(targets.map((c) => deliverWebhook(c, event, payload)))
  })()
}
