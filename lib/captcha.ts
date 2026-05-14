/**
 * hCaptcha verification.
 *
 * Set HCAPTCHA_SECRET_KEY in env to enable. When the variable is absent
 * (local dev, test runners), verification is skipped and the function
 * always returns true so that the contact form still works without a
 * real hCaptcha account.
 *
 * Required env:
 *   HCAPTCHA_SECRET_KEY       — secret from hcaptcha.com dashboard
 * Optional public env (passed to the frontend widget):
 *   NEXT_PUBLIC_HCAPTCHA_SITE_KEY — site key for the HCaptcha React widget
 */

const SITEVERIFY_URL = "https://hcaptcha.com/siteverify"

export async function verifyCaptcha(token: string): Promise<boolean> {
  const secret = process.env.HCAPTCHA_SECRET_KEY
  if (!secret) return true // dev / test — skip

  if (!token || token.trim() === "") return false

  try {
    const res = await fetch(SITEVERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token }).toString(),
    })

    if (!res.ok) return false

    const data = (await res.json()) as { success: boolean; "error-codes"?: string[] }
    return data.success === true
  } catch {
    return false
  }
}
