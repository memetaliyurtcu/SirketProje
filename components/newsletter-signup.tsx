"use client"

import { useState } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Mail, CheckCircle, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

interface NewsletterSignupProps {
  locale?: string
  className?: string
  labels?: {
    placeholder?: string
    subscribe?: string
    success?: string
    error?: string
  }
}

export function NewsletterSignup({
  locale,
  className,
  labels = {},
}: NewsletterSignupProps) {
  const {
    placeholder = "Enter your email",
    subscribe = "Subscribe",
    success = "Thanks! You've been subscribed.",
    error: errorLabel = "Something went wrong — please try again.",
  } = labels

  const [email, setEmail] = useState("")
  const [state, setState] = useState<"idle" | "loading" | "success" | "error">("idle")
  const [errorMsg, setErrorMsg] = useState("")

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email || state === "loading") return

    setState("loading")
    setErrorMsg("")

    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, locale }),
      })

      if (res.ok) {
        setState("success")
        setEmail("")
      } else {
        const data = await res.json().catch(() => ({}))
        setErrorMsg(data.error ?? errorLabel)
        setState("error")
      }
    } catch {
      setErrorMsg(errorLabel)
      setState("error")
    }
  }

  if (state === "success") {
    return (
      <div className={cn("flex items-center gap-2 text-sm text-green-600 font-medium", className)}>
        <CheckCircle className="h-4 w-4 shrink-0" />
        {success}
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className={cn("flex gap-2 max-w-sm", className)}>
      <div className="relative flex-1">
        <Mail className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="email"
          placeholder={placeholder}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="pl-8"
          required
          disabled={state === "loading"}
          aria-label="Email address for newsletter"
        />
      </div>
      <Button type="submit" disabled={state === "loading" || !email}>
        {state === "loading" ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          subscribe
        )}
      </Button>
      {state === "error" && errorMsg && (
        <p className="absolute mt-10 text-xs text-destructive">{errorMsg}</p>
      )}
    </form>
  )
}
