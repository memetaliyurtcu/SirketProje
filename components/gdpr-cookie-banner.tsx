"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Cookie } from "lucide-react"
import { Button } from "@/components/ui/button"

const STORAGE_KEY = "cookie-consent"

export function GdprCookieBanner() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    try {
      if (!localStorage.getItem(STORAGE_KEY)) setVisible(true)
    } catch {
      // localStorage unavailable (e.g. private mode with restrictions)
    }
  }, [])

  function persist(value: "accepted" | "declined") {
    try {
      localStorage.setItem(STORAGE_KEY, value)
    } catch {}
    setVisible(false)
  }

  if (!visible) return null

  return (
    <div
      role="dialog"
      aria-label="Cookie consent"
      aria-live="polite"
      className="fixed bottom-0 left-0 right-0 z-50 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 shadow-lg"
    >
      <div className="container mx-auto px-4 py-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <Cookie className="w-5 h-5 shrink-0 text-muted-foreground mt-0.5 sm:mt-0" aria-hidden />
        <p className="text-sm text-muted-foreground flex-1">
          We use cookies to improve your experience and analyse site traffic.{" "}
          <Link href="/privacy" className="underline underline-offset-2 hover:text-foreground transition-colors">
            Privacy policy
          </Link>
          .
        </p>
        <div className="flex gap-2 shrink-0">
          <Button size="sm" variant="outline" onClick={() => persist("declined")}>
            Decline
          </Button>
          <Button size="sm" onClick={() => persist("accepted")}>
            Accept all
          </Button>
        </div>
      </div>
    </div>
  )
}
