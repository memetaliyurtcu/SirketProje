"use client"

import { Check, Clock, Loader2, AlertCircle } from "lucide-react"
import { cn } from "@/lib/utils"

type AutoSaveState = "idle" | "pending" | "saving" | "saved" | "error"

interface AutoSaveIndicatorProps {
  state: AutoSaveState
  lastSavedAt: Date | null
  className?: string
}

const STATE_CONFIG: Record<
  AutoSaveState,
  { icon: React.ElementType | null; text: string; color: string }
> = {
  idle: { icon: null, text: "", color: "" },
  pending: { icon: Clock, text: "Unsaved changes", color: "text-muted-foreground" },
  saving: { icon: Loader2, text: "Saving…", color: "text-muted-foreground" },
  saved: { icon: Check, text: "Saved", color: "text-green-600 dark:text-green-400" },
  error: { icon: AlertCircle, text: "Save failed", color: "text-destructive" },
}

export function AutoSaveIndicator({ state, lastSavedAt, className }: AutoSaveIndicatorProps) {
  const { icon: Icon, text, color } = STATE_CONFIG[state]

  if (state === "idle") return null

  return (
    <span className={cn("flex items-center gap-1 text-xs", color, className)}>
      {Icon && (
        <Icon
          className={cn("h-3.5 w-3.5 shrink-0", state === "saving" && "animate-spin")}
          aria-hidden="true"
        />
      )}
      <span>
        {text}
        {state === "saved" && lastSavedAt && (
          <span className="ml-1 opacity-60">
            at {lastSavedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </span>
        )}
      </span>
    </span>
  )
}
