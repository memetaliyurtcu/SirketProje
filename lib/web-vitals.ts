"use client"

/**
 * Core Web Vitals collector using native PerformanceObserver.
 * No npm package required. Metrics sent to /api/analytics/vitals.
 *
 * Call initWebVitals() once from a client layout component.
 */

export interface VitalEntry {
  name: "LCP" | "FCP" | "CLS" | "TTFB" | "INP"
  value: number
  rating: "good" | "needs-improvement" | "poor"
  path: string
}

// Thresholds from https://web.dev/vitals/
const THRESHOLDS: Record<string, [number, number]> = {
  LCP: [2500, 4000],
  FCP: [1800, 3000],
  CLS: [0.1, 0.25],
  TTFB: [800, 1800],
  INP: [200, 500],
}

function getRating(name: string, value: number): VitalEntry["rating"] {
  const bounds = THRESHOLDS[name]
  if (!bounds) return "good"
  const [good, poor] = bounds
  if (value <= good) return "good"
  if (value <= poor) return "needs-improvement"
  return "poor"
}

async function sendVital(entry: VitalEntry): Promise<void> {
  try {
    await fetch("/api/analytics/vitals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entry),
      keepalive: true,
    })
  } catch {
    // fire-and-forget
  }
}

export function initWebVitals(): void {
  if (typeof window === "undefined" || typeof PerformanceObserver === "undefined") return

  const path = window.location.pathname

  // TTFB via Navigation Timing API
  try {
    const [nav] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[]
    if (nav) {
      const ttfb = nav.responseStart - nav.requestStart
      void sendVital({ name: "TTFB", value: ttfb, rating: getRating("TTFB", ttfb), path })
    }
  } catch { /* unsupported */ }

  // FCP
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.name === "first-contentful-paint") {
          void sendVital({ name: "FCP", value: entry.startTime, rating: getRating("FCP", entry.startTime), path })
        }
      }
    }).observe({ type: "paint", buffered: true })
  } catch { /* unsupported */ }

  // LCP — report the last entry (it updates until user interaction)
  try {
    let latestLcp = 0
    const lcpObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        latestLcp = entry.startTime
      }
    })
    lcpObserver.observe({ type: "largest-contentful-paint", buffered: true })

    const flush = () => {
      if (latestLcp > 0) {
        void sendVital({ name: "LCP", value: latestLcp, rating: getRating("LCP", latestLcp), path })
        latestLcp = 0
      }
    }
    window.addEventListener("visibilitychange", flush, { once: true })
    window.addEventListener("pagehide", flush, { once: true })
  } catch { /* unsupported */ }

  // CLS — accumulate until page hidden
  try {
    let cls = 0
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const ls = entry as PerformanceEntry & { hadRecentInput?: boolean; value?: number }
        if (!ls.hadRecentInput) cls += ls.value ?? 0
      }
    }).observe({ type: "layout-shift", buffered: true })

    window.addEventListener(
      "visibilitychange",
      () => {
        if (document.visibilityState === "hidden") {
          void sendVital({ name: "CLS", value: cls, rating: getRating("CLS", cls), path })
        }
      },
      { once: true },
    )
  } catch { /* unsupported */ }

  // INP via Event Timing API
  try {
    let maxInp = 0
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const et = entry as PerformanceEntry & { processingStart?: number; processingEnd?: number }
        if (et.processingStart !== undefined) {
          const inp = et.processingStart - entry.startTime
          if (inp > maxInp) maxInp = inp
        }
      }
    }).observe({ type: "event", durationThreshold: 16, buffered: true } as PerformanceObserverInit & { durationThreshold?: number })

    window.addEventListener(
      "pagehide",
      () => {
        if (maxInp > 0) {
          void sendVital({ name: "INP", value: maxInp, rating: getRating("INP", maxInp), path })
        }
      },
      { once: true },
    )
  } catch { /* unsupported */ }
}
