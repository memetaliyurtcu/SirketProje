"use client"

import type { AnalyticsEventType } from "./types"

interface TrackOptions {
  contentType?: string
  contentId?: string
  downloadId?: string
  category?: string
  language?: string
}

/**
 * Fire-and-forget client-side analytics event.
 * Sends to `/api/analytics/track` and — when GA4 is loaded — also
 * forwards as a custom event so both sinks stay in sync.
 */
export async function track(
  type: AnalyticsEventType,
  options: TrackOptions = {}
): Promise<void> {
  try {
    // Internal analytics endpoint
    await fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, ...options }),
      // Best-effort — don't block UI on response
      keepalive: true,
    })
  } catch {
    // Swallow — analytics must never break the user flow
  }

  // Forward to Google Analytics 4 if gtag is available
  try {
    if (typeof window !== "undefined" && typeof (window as unknown as { gtag?: unknown }).gtag === "function") {
      const gtag = (window as unknown as { gtag: (...args: unknown[]) => void }).gtag
      gtag("event", type, {
        content_type: options.contentType,
        content_id: options.contentId,
        download_id: options.downloadId,
        category: options.category,
        language: options.language,
      })
    }
  } catch {
    // ignore GA errors
  }
}

/**
 * Track a page view. Call once per route change from a client component.
 */
export function trackPageView(path: string): void {
  void track("page_view", {})

  try {
    if (typeof window !== "undefined" && typeof (window as unknown as { gtag?: unknown }).gtag === "function") {
      const gtag = (window as unknown as { gtag: (...args: unknown[]) => void }).gtag
      gtag("event", "page_view", { page_path: path })
    }
  } catch {
    // ignore
  }
}

/**
 * Track a content view (article, activity, publication).
 */
export function trackContentView(contentType: string, contentId: string): void {
  void track("content_view", { contentType, contentId })
}

/**
 * Track a download click.
 */
export function trackDownload(
  downloadId: string,
  category?: string,
  language?: string
): void {
  void track("download_click", { downloadId, category, language })
}

/**
 * Track a contact form submission.
 */
export function trackContactSubmit(): void {
  void track("contact_submit")
}
