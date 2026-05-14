"use client"

import { useEffect, useRef } from "react"
import { usePathname } from "next/navigation"

export function ContentViewTracker({ contentId, contentType }: { contentId: string, contentType: string }) {
  const firedRef = useRef(false)
  const pathname = usePathname()

  useEffect(() => {
    if (firedRef.current || pathname.startsWith("/admin")) return
    firedRef.current = true

    // Retrieve sessionId
    const sessionId = localStorage.getItem("analytics_session_id")

    fetch("/api/analytics/pageview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            type: "content_view",
            contentId,
            contentType,
            path: pathname,
            sessionId
        })
    }).catch(() => {})

  }, [contentId, contentType, pathname])

  return null
}
