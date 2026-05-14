import type { NextRequest } from "next/server"
import { createHash } from "crypto"

interface RateLimitRecord {
  count: number
  resetTime: number
}

// In-memory store (use Redis/Upstash in production)
const rateLimitStore = new Map<string, RateLimitRecord>()

export interface RateLimitConfig {
  windowMs: number // Time window in milliseconds
  maxRequests: number // Max requests per window
}

export function getClientIPHash(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for")
  const ip = forwarded ? forwarded.split(",")[0].trim() : "unknown"
  return createHash("sha256").update(ip).digest("hex").substring(0, 16)
}

export function rateLimit(
  key: string,
  config: RateLimitConfig = { windowMs: 60000, maxRequests: 10 },
): { allowed: boolean; remaining: number; resetTime: number } {
  const now = Date.now()
  const record = rateLimitStore.get(key)

  // Clean up expired records periodically
  if (Math.random() < 0.01) {
    cleanupExpiredRecords()
  }

  if (!record || now > record.resetTime) {
    rateLimitStore.set(key, { count: 1, resetTime: now + config.windowMs })
    return {
      allowed: true,
      remaining: config.maxRequests - 1,
      resetTime: now + config.windowMs,
    }
  }

  if (record.count >= config.maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      resetTime: record.resetTime,
    }
  }

  record.count++
  return {
    allowed: true,
    remaining: config.maxRequests - record.count,
    resetTime: record.resetTime,
  }
}

function cleanupExpiredRecords() {
  const now = Date.now()
  for (const [key, record] of rateLimitStore.entries()) {
    if (now > record.resetTime) {
      rateLimitStore.delete(key)
    }
  }
}

export function isBot(request: NextRequest): boolean {
  const userAgent = request.headers.get("user-agent") || ""
  const botPatterns = [
    /bot/i,
    /crawler/i,
    /spider/i,
    /scraper/i,
    /curl/i,
    /wget/i,
    /python-requests/i,
    /java\//i,
    /go-http-client/i,
    /libwww/i,
  ]

  return botPatterns.some((pattern) => pattern.test(userAgent))
}
