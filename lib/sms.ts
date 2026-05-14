/**
 * Provider-agnostic SMS sending helper.
 *
 * Supported providers (set SMS_PROVIDER env var):
 *   twilio  — TWILIO_ACCOUNT_SID + TWILIO_AUTH_TOKEN + TWILIO_FROM_NUMBER
 *   vonage  — VONAGE_API_KEY + VONAGE_API_SECRET + VONAGE_FROM_NUMBER
 *
 * When SMS_PROVIDER is unset or credentials are missing the call is a no-op
 * (returns { success: false, skipped: true }) so dev/test environments work
 * without SMS credentials.
 */

export interface SmsPayload {
  to: string
  body: string
}

export interface SmsResult {
  success: boolean
  /** True when the provider is not configured — treated as non-fatal */
  skipped?: boolean
  error?: string
}

// ── Twilio ───────────────────────────────────────────────────────────────────

async function sendViaTwilio(payload: SmsPayload): Promise<SmsResult> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID
  const authToken = process.env.TWILIO_AUTH_TOKEN
  const from = process.env.TWILIO_FROM_NUMBER

  if (!accountSid || !authToken || !from) {
    return { success: false, skipped: true }
  }

  const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`
  const credentials = Buffer.from(`${accountSid}:${authToken}`).toString("base64")

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ To: payload.to, From: from, Body: payload.body }).toString(),
  })

  if (!res.ok) {
    const detail = await res.text().catch(() => res.statusText)
    return { success: false, error: `Twilio ${res.status}: ${detail}` }
  }

  return { success: true }
}

// ── Vonage (Nexmo) ────────────────────────────────────────────────────────────

async function sendViaVonage(payload: SmsPayload): Promise<SmsResult> {
  const apiKey = process.env.VONAGE_API_KEY
  const apiSecret = process.env.VONAGE_API_SECRET
  const from = process.env.VONAGE_FROM_NUMBER ?? "CMS"

  if (!apiKey || !apiSecret) {
    return { success: false, skipped: true }
  }

  const res = await fetch("https://rest.nexmo.com/sms/json", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: apiKey,
      api_secret: apiSecret,
      from,
      to: payload.to,
      text: payload.body,
    }),
  })

  if (!res.ok) {
    return { success: false, error: `Vonage HTTP ${res.status}` }
  }

  const data = (await res.json()) as { messages?: Array<{ status: string; "error-text"?: string }> }
  const msg = data.messages?.[0]
  if (msg?.status !== "0") {
    return { success: false, error: msg?.["error-text"] ?? "Unknown Vonage error" }
  }

  return { success: true }
}

// ── Public API ────────────────────────────────────────────────────────────────

export async function sendSms(payload: SmsPayload): Promise<SmsResult> {
  const provider = (process.env.SMS_PROVIDER ?? "").toLowerCase()

  try {
    switch (provider) {
      case "twilio":
        return await sendViaTwilio(payload)
      case "vonage":
      case "nexmo":
        return await sendViaVonage(payload)
      default:
        return { success: false, skipped: true }
    }
  } catch (err) {
    return { success: false, error: String(err) }
  }
}
