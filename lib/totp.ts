/**
 * TOTP (Time-based One-Time Password) — RFC 6238 implementation.
 *
 * Uses Node.js crypto (HMAC-SHA1). Compatible with Google Authenticator,
 * Authy, and any RFC 6238-compliant authenticator app.
 *
 * Usage flow:
 *  1. Admin calls generateTotpSecret() and stores it in the user document
 *  2. Admin scans the QR code in an authenticator app
 *  3. On each login, the user provides a 6-digit code verified by verifyTotp()
 *  4. To disable TOTP, delete the totpSecret field from the user document
 */

import { createHmac, randomBytes } from "crypto"

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"
const TOTP_DIGITS = 6
const TOTP_STEP = 30 // seconds
const TOTP_WINDOW = 1 // allow ±1 step to tolerate clock skew

// ── Base32 encoding ──────────────────────────────────────────────────────────

export function base32Encode(buffer: Buffer): string {
  let result = ""
  let bits = 0
  let value = 0

  for (const byte of buffer) {
    value = (value << 8) | byte
    bits += 8
    while (bits >= 5) {
      result += BASE32_ALPHABET[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }

  if (bits > 0) {
    result += BASE32_ALPHABET[(value << (5 - bits)) & 31]
  }

  return result
}

export function base32Decode(input: string): Buffer {
  const normalised = input.toUpperCase().replace(/[^A-Z2-7]/g, "")
  const bytes: number[] = []
  let bits = 0
  let value = 0

  for (const char of normalised) {
    const idx = BASE32_ALPHABET.indexOf(char)
    if (idx === -1) continue
    value = (value << 5) | idx
    bits += 5
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255)
      bits -= 8
    }
  }

  return Buffer.from(bytes)
}

// ── HOTP core ────────────────────────────────────────────────────────────────

function hotp(secret: Buffer, counter: number): number {
  const counterBuffer = Buffer.alloc(8)
  let remaining = counter
  for (let i = 7; i >= 0; i--) {
    counterBuffer[i] = remaining & 0xff
    remaining = Math.floor(remaining / 256)
  }

  const hmac = createHmac("sha1", secret).update(counterBuffer).digest()
  const offset = hmac[hmac.length - 1] & 0x0f
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff)

  return code % 10 ** TOTP_DIGITS
}

// ── TOTP ─────────────────────────────────────────────────────────────────────

function currentCounter(timestamp = Date.now()): number {
  return Math.floor(timestamp / 1000 / TOTP_STEP)
}

/** Generate a new random TOTP secret (base32-encoded, 16 bytes). */
export function generateTotpSecret(): string {
  return base32Encode(randomBytes(16))
}

/**
 * Generate the current 6-digit TOTP code for a secret.
 * Pad with leading zeros if necessary.
 */
export function generateTotp(secret: string, timestamp = Date.now()): string {
  const key = base32Decode(secret)
  const code = hotp(key, currentCounter(timestamp))
  return String(code).padStart(TOTP_DIGITS, "0")
}

/**
 * Verify a user-provided code against the secret.
 * Checks ±TOTP_WINDOW time steps to tolerate clock skew.
 */
export function verifyTotp(secret: string, code: string, timestamp = Date.now()): boolean {
  const key = base32Decode(secret)
  const counter = currentCounter(timestamp)
  const normalised = code.replace(/\s/g, "")

  for (let delta = -TOTP_WINDOW; delta <= TOTP_WINDOW; delta++) {
    const expected = String(hotp(key, counter + delta)).padStart(TOTP_DIGITS, "0")
    if (expected === normalised) return true
  }

  return false
}

/**
 * Build a QR code URL for the authenticator app enrollment.
 * Returns the otpauth:// URI — pass it to any QR code renderer.
 */
export function buildOtpAuthUri(secret: string, email: string, issuer = "CMS Admin"): string {
  const label = encodeURIComponent(`${issuer}:${email}`)
  return `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=${TOTP_DIGITS}&period=${TOTP_STEP}`
}
