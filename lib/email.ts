/**
 * Provider-agnostic email sending.
 *
 * Configure via env vars:
 *   EMAIL_PROVIDER=resend|none   (default: none — dev-logs only, no actual send)
 *   RESEND_API_KEY=re_...        (required when EMAIL_PROVIDER=resend)
 *   EMAIL_FROM=noreply@example.com
 *   ADMIN_NOTIFY_EMAIL=admin@example.com   (contact-form notifications)
 *
 * To add SMTP support, install nodemailer and uncomment the smtp branch.
 */

export interface EmailOptions {
  to: string | string[]
  subject: string
  html: string
  text?: string
  replyTo?: string
}

type EmailResult = { success: boolean; error?: string }

export async function sendEmail(options: EmailOptions): Promise<EmailResult> {
  const provider = process.env.EMAIL_PROVIDER ?? "none"

  if (provider === "resend") return sendViaResend(options)

  // No provider configured — log in non-production so devs can verify output
  if (process.env.NODE_ENV !== "production") {
    console.log("[email:dev] to=%s subject=%s", options.to, options.subject)
  }
  return { success: true }
}

async function sendViaResend(options: EmailOptions): Promise<EmailResult> {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) return { success: false, error: "RESEND_API_KEY not set" }

  const from = process.env.EMAIL_FROM ?? "noreply@example.com"
  const to = Array.isArray(options.to) ? options.to : [options.to]

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to,
        subject: options.subject,
        html: options.html,
        text: options.text,
        reply_to: options.replyTo,
      }),
    })

    if (!res.ok) {
      const body = await res.text()
      return { success: false, error: body }
    }
    return { success: true }
  } catch (err) {
    return { success: false, error: String(err) }
  }
}
