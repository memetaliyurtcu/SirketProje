import { createHash } from "crypto"
import { adminDb, isAdminInitialized } from "./admin"
import { FieldValue, Timestamp } from "firebase-admin/firestore"
import { AnalyticsEvent, SystemLog, AuditLog } from "./types"
import { isFeatureEnabled } from "@/modules/registry"

export const ANALYTICS_COLLECTION = "analyticsEvents"
export const DAILY_STATS_COLLECTION = "analyticsDaily"
export const AUDIT_LOGS_COLLECTION = "auditLogs"
export const SYSTEM_LOGS_COLLECTION = "systemLogs"

/**
 * Hash IP address with salt to preserve privacy
 */
export function hashIp(ip: string): string {
  const salt = process.env.ANALYTICS_SALT || "default-salt-change-me"
  return createHash("sha256")
    .update(ip + salt)
    .digest("hex")
}

/**
 * Record a raw analytics event and update daily aggregations.
 * No-op when the `analytics-tracking` feature flag is disabled.
 */
export async function recordAnalyticsEvent(event: Omit<AnalyticsEvent, "timestamp">) {
  if (!isFeatureEnabled("analytics-tracking")) return
  if (!isAdminInitialized()) return
  try {
    const timestamp = Timestamp.now()
    const docData: Record<string, unknown> = {
      ...event,
      timestamp,
    }

    // Remove undefined values (Firestore rejects them)
    Object.keys(docData).forEach((key) => docData[key] === undefined && delete docData[key])

    // 1. Save raw event (short retention)
    await adminDb.collection(ANALYTICS_COLLECTION).add(docData)

    // 2. Update Daily Stats
    const dateKey = new Date().toISOString().split("T")[0] // YYYY-MM-DD
    const dailyRef = adminDb.collection(DAILY_STATS_COLLECTION).doc(dateKey)

    const updates: Record<string, unknown> = {}

    // Base counters
    if (event.type === "page_view") {
      updates.pageViewsTotal = FieldValue.increment(1)
      if (event.path) {
        // Safe encoding for map keys: replace . and /
        const safePath = event.path.replace(/\./g, "_DOT_")
        updates[`pageViewsByPath.${safePath}`] = FieldValue.increment(1)
      }
      if (event.contentId) {
        updates[`contentViewsById.${event.contentId}`] = FieldValue.increment(1)
      }
      if (event.country) {
        updates[`viewsByCountry.${event.country}`] = FieldValue.increment(1)
      }
      if (event.referrerDomain) {
        // Sanitize generic domains
        const domain = event.referrerDomain.replace(/\./g, "_DOT_")
        updates[`viewsByReferrer.${domain}`] = FieldValue.increment(1)
      }
    } else if (event.type === "content_view" && event.contentId) {
      // Distinct content view event
      updates[`contentViewsById.${event.contentId}`] = FieldValue.increment(1)
    } else if (event.type === "download_click") {
      if (event.result !== "blocked") {
        if (event.downloadId) {
          updates[`downloadsById.${event.downloadId}`] = FieldValue.increment(1)
          updates.downloadsTotal = FieldValue.increment(1)
        }
        if (event.category) {
          updates[`downloadsByCategory.${event.category}`] = FieldValue.increment(1)
        }
        if (event.language) {
          updates[`downloadsByLanguage.${event.language}`] = FieldValue.increment(1)
        }
      } else {
        updates.blockedTotal = FieldValue.increment(1)
      }
    } else if (event.type === "contact_submit") {
      updates.contactSubmissionsTotal = FieldValue.increment(1)
    }

    // Attempt update
    await dailyRef.set(
      {
        date: dateKey,
        ...updates,
      },
      { merge: true }
    )
  } catch (error) {
    console.error("Failed to record analytics event:", error)
    // Fallback: log to system logs if possible, but avoid infinite loop
  }
}

/**
 * Record a system log (error, security, etc)
 */
export async function recordSystemLog(log: Omit<SystemLog, "timestamp" | "id">) {
  if (!isAdminInitialized()) return
  try {
    const docData: Record<string, unknown> = {
      ...log,
      timestamp: Timestamp.now(),
    }
    Object.keys(docData).forEach((key) => docData[key] === undefined && delete docData[key])

    await adminDb.collection(SYSTEM_LOGS_COLLECTION).add(docData)

    // Update daily error stats
    if (log.level === "error") {
      const dateKey = new Date().toISOString().split("T")[0]
      const dailyRef = adminDb.collection(DAILY_STATS_COLLECTION).doc(dateKey)
      await dailyRef.set(
        {
          date: dateKey,
          errorsTotal: FieldValue.increment(1),
        },
        { merge: true }
      )
    }
  } catch (error) {
    console.error("Failed to record system log:", error)
  }
}

/**
 * Record an audit log for admin actions. No-op when the `audit-log`
 * feature flag is disabled.
 */
export async function recordAuditLog(log: Omit<AuditLog, "timestamp" | "id">) {
  if (!isFeatureEnabled("audit-log")) return
  if (!isAdminInitialized()) return
  try {
    const docData: Record<string, unknown> = {
      ...log,
      timestamp: Timestamp.now(),
    }
    Object.keys(docData).forEach((key) => docData[key] === undefined && delete docData[key])

    await adminDb.collection(AUDIT_LOGS_COLLECTION).add(docData)
  } catch (error) {
    console.error("Failed to record audit log:", error)
  }
}

/**
 * Check Rate Limit
 * Returns true if allowed, false if blocked
 */
export async function checkRateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<boolean> {
  if (!isAdminInitialized()) return true
  const now = Date.now()
  const windowId = Math.floor(now / (windowSeconds * 1000))
  const docId = `${key}_${windowId}`

  // Atomic increment — everything inside try so Proxy throws are caught and fail-open.
  try {
    const ref = adminDb.collection("rateLimits").doc(docId)
    const res = await adminDb.runTransaction(async (t) => {
      const doc = await t.get(ref)
      let count = 0
      if (doc.exists) {
        count = doc.data()?.count || 0
      }

      if (count >= limit) {
        return false // Blocked
      }

      t.set(
        ref,
        { count: count + 1, expireAt: Timestamp.fromMillis(now + windowSeconds * 1000 * 2) },
        { merge: true }
      )
      return true
    })
    return res
  } catch (error) {
    console.error("Rate limit check failed", error)
    return true // Fail open
  }
}
