import { type NextRequest, NextResponse } from "next/server"
import { validateContactForm, type ContactFormData } from "@/lib/contact"
import { adminDb } from "@/lib/admin"
import { recordAnalyticsEvent, checkRateLimit, hashIp } from "@/lib/analytics-server"
import { sendEmail } from "@/lib/email"
import { dispatchWebhook } from "@/lib/webhooks"
import { verifyCaptcha } from "@/lib/captcha"

export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0] || "unknown"
    const hashedIp = hashIp(ip)

    // Rate limiting (5 requests / min)
    const allowed = await checkRateLimit(`contact_${hashedIp}`, 5, 60)

    if (!allowed) {
      await recordAnalyticsEvent({
        type: "contact_submit",
        result: "blocked",
        ipHash: hashedIp
      })
      return NextResponse.json({ success: false, error: "Too many requests. Please try again later." }, { status: 429 })
    }

    // Parse request body
    const body = await request.json()

    // hCaptcha verification
    const captchaToken = (body["h-captcha-response"] as string) || ""
    const captchaValid = await verifyCaptcha(captchaToken)
    if (!captchaValid) {
      await recordAnalyticsEvent({ type: "contact_submit", result: "blocked", ipHash: hashedIp })
      return NextResponse.json({ success: false, error: "CAPTCHA verification failed. Please try again." }, { status: 400 })
    }
    const formData: ContactFormData = {
      name: body.name || "",
      email: body.email || "",
      message: body.message || "",
      honeypot: body.website || "", // Honeypot field
    }

    // Validate form data
    const validation = validateContactForm(formData)
    if (!validation.valid) {
      // Check if it's a bot (honeypot filled)
      if (validation.errors.honeypot) {
         await recordAnalyticsEvent({
            type: "contact_submit",
            result: "blocked",
            ipHash: hashedIp,
            uaFamily: "Bot"
         })
        // Silently reject bot submissions
        return NextResponse.json({ success: true })
      }

      return NextResponse.json(
        { success: false, error: "Validation failed", errors: validation.errors },
        { status: 400 },
      )
    }

    // Store in Firestore
    // Note: Dashboard checks "contactMessages", check name used in "messages" in existing code?
    // In types.ts/admin dashboard, collection is "contactMessages".
    // In this file it was "messages". admin/page.tsx queries "contactMessages".
    // I should check which one is correct.
    // Dashboard page: `getDocs(collection(db, "contactMessages"))`
    // This API was `collection("messages")`.
    // Discrepancy!
    // I will switch this API to "contactMessages" to fix the discrepancy too!
    
    const messagesCollection = adminDb.collection("contactMessages")
    await messagesCollection.add({
      name: formData.name.trim(),
      email: formData.email.trim().toLowerCase(),
      message: formData.message.trim(),
      // Legacy field compatibility
      isRead: false,
      read: false,
      ipHash: hashedIp,
      createdAt: new Date(),
    })
    
    // Log Analytics
    await recordAnalyticsEvent({
        type: "contact_submit",
        ipHash: hashedIp
    })

    // Notify admin via email (fire-and-forget — don't fail the request if email fails)
    const notifyEmail = process.env.ADMIN_NOTIFY_EMAIL
    if (notifyEmail) {
      sendEmail({
        to: notifyEmail,
        subject: `New contact message from ${formData.name.trim()}`,
        html: `<p><strong>Name:</strong> ${formData.name.trim()}</p><p><strong>Email:</strong> ${formData.email.trim()}</p><p><strong>Message:</strong></p><p>${formData.message.trim().replace(/\n/g, "<br>")}</p>`,
        text: `Name: ${formData.name.trim()}\nEmail: ${formData.email.trim()}\n\nMessage:\n${formData.message.trim()}`,
        replyTo: formData.email.trim(),
      }).catch((err) => console.error("[contact] email notification failed:", err))
    }

    dispatchWebhook("contact.submitted", {
      name: formData.name.trim(),
      email: formData.email.trim(),
    })

    return NextResponse.json({ success: true, message: "Message sent successfully" })
  } catch (error) {
    console.error("Contact form error:", error)
    return NextResponse.json(
      { success: false, error: "Failed to send message. Please try again later." },
      { status: 500 },
    )
  }
}
