"use client"

import { usePathname, useSearchParams } from "next/navigation"
import { useEffect, useRef, Suspense } from "react"

function AnalyticsTracker() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const lastPathRef = useRef<string | null>(null)

  useEffect(() => {
    // Skip admin routes
    if (pathname.startsWith("/admin")) return

    // Prevent duplicate firing in dev (React strict mode)
    const fullPath = pathname + (searchParams.toString() ? `?${searchParams.toString()}` : "")
    if (lastPathRef.current === fullPath) return
    lastPathRef.current = fullPath

    // Session ID logic
    let sessionId = localStorage.getItem("analytics_session_id")
    if (!sessionId) {
      // Fallback for browsers that don't support crypto.randomUUID
      sessionId = typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
          const r = Math.random() * 16 | 0
          const v = c === 'x' ? r : (r & 0x3 | 0x8)
          return v.toString(16)
        })
      localStorage.setItem("analytics_session_id", sessionId)
    }

    // Determine basic content type from path
    let contentType = "page"
    if (pathname.startsWith("/publications")) contentType = "publication"
    else if (pathname.startsWith("/project-activity")) contentType = "activity"
    else if (pathname.startsWith("/downloads")) contentType = "download_listing"
    else if (pathname === "/contact") contentType = "contact"

    // Fire Page View
    const trackPageView = async () => {
      try {
        await fetch("/api/analytics/pageview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            path: fullPath,
            contentType,
            referrerDomain: document.referrer ? new URL(document.referrer).hostname : undefined,
            sessionId,
            uaFamily: "browser" // simplistic
          })
        })
      } catch (err) {
        // ignore
      }
    }

    // Debounce slightly
    const timer = setTimeout(trackPageView, 500)

    return () => clearTimeout(timer)
  }, [pathname, searchParams])

  return null
}

export function AnalyticsProvider() {
  return (
    <Suspense fallback={null}>
      <AnalyticsTracker />
    </Suspense>
  )
}
