"use client"

/**
 * A drop-in textarea/input field that captures the same piece of content in
 * several languages. Tailored for this admin, but generic enough to reuse
 * on any future Firestore model that has a `LocalizedText` field.
 *
 * UX features:
 *   - Segmented control with flag + locale code; per-locale status dot
 *     (empty · partial · complete) derived from a configurable threshold
 *   - Completion progress bar + "N / M languages filled" badge
 *   - Character counter with a "% of primary" ratio so translators can
 *     sanity-check length parity at a glance
 *   - One-click "Copy from <primary>" to seed an empty locale from the primary
 *     one (handy before running a translation pass)
 *   - One-click "Clear" for the current locale
 *   - Keyboard shortcuts: Alt+1..N switch locales (active when focus is
 *     inside the textarea)
 *   - Works for both multi-line (textarea) and single-line (input) content
 */

import { useCallback, useEffect, useId, useMemo, useState } from "react"
import { CheckCircle2, Circle, CircleDot, Copy, Eraser, Languages } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/textarea"
import { cn } from "@/lib/utils"

export type LocaleOption = {
  code: string
  label: string
  flag: string
}

export type LocalizedValue = Record<string, string>

interface LocalizedTextFieldProps {
  label: string
  locales: LocaleOption[]
  value: LocalizedValue
  onChange: (next: LocalizedValue) => void
  /** Which locale is the reference for char-count ratio + "copy from" seed. */
  primaryLocale?: string
  /** Characters below this count count as "partial" (dot = amber). */
  partialThreshold?: number
  /** Render an <input> instead of a <textarea>. */
  singleLine?: boolean
  rows?: number
  placeholder?: string
  description?: string
  className?: string
}

function statusFor(
  text: string,
  partialThreshold: number,
): "empty" | "partial" | "complete" {
  const trimmed = text.trim()
  if (trimmed.length === 0) return "empty"
  if (trimmed.length < partialThreshold) return "partial"
  return "complete"
}

const statusTone: Record<
  ReturnType<typeof statusFor>,
  { dot: string; label: string; ring: string }
> = {
  empty: {
    dot: "bg-muted-foreground/30",
    label: "Empty",
    ring: "",
  },
  partial: {
    dot: "bg-amber-500",
    label: "Partial",
    ring: "ring-amber-500/30",
  },
  complete: {
    dot: "bg-emerald-500",
    label: "Complete",
    ring: "ring-emerald-500/30",
  },
}

export function LocalizedTextField({
  label,
  locales,
  value,
  onChange,
  primaryLocale = locales[0]?.code ?? "en",
  partialThreshold = 20,
  singleLine = false,
  rows = 6,
  placeholder,
  description,
  className,
}: LocalizedTextFieldProps) {
  const [active, setActive] = useState<string>(primaryLocale)
  const baseId = useId()

  const activeLocale = locales.find((l) => l.code === active) ?? locales[0]
  const primary = locales.find((l) => l.code === primaryLocale) ?? locales[0]

  const statuses = useMemo(() => {
    return Object.fromEntries(
      locales.map((l) => [l.code, statusFor(value[l.code] || "", partialThreshold)]),
    ) as Record<string, ReturnType<typeof statusFor>>
  }, [locales, value, partialThreshold])

  const completeCount = useMemo(
    () => Object.values(statuses).filter((s) => s === "complete").length,
    [statuses],
  )
  const progress = locales.length > 0 ? (completeCount / locales.length) * 100 : 0

  const currentText = value[active] || ""
  const currentLen = currentText.length
  const primaryLen = (value[primaryLocale] || "").length
  const ratio = primaryLen > 0 ? Math.round((currentLen / primaryLen) * 100) : null

  const setCurrent = useCallback(
    (text: string) => onChange({ ...value, [active]: text }),
    [onChange, value, active],
  )

  const copyFromPrimary = useCallback(() => {
    if (active === primaryLocale) return
    const src = value[primaryLocale] || ""
    if (!src) return
    onChange({ ...value, [active]: src })
  }, [active, primaryLocale, value, onChange])

  const clearCurrent = useCallback(() => {
    onChange({ ...value, [active]: "" })
  }, [active, value, onChange])

  // Alt+1..N to switch locale while focus is inside the field
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (!e.altKey) return
      const target = e.target as HTMLElement | null
      const withinField = target?.closest?.(`[data-localized-field-id="${baseId}"]`)
      if (!withinField) return
      const idx = Number.parseInt(e.key, 10)
      if (!Number.isNaN(idx) && idx >= 1 && idx <= locales.length) {
        e.preventDefault()
        setActive(locales[idx - 1].code)
      }
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [locales, baseId])

  const activeHint =
    ratio !== null && active !== primaryLocale
      ? `${currentLen} chars · ${ratio}% of ${primary.label}`
      : active === primaryLocale
      ? `${currentLen} chars · primary`
      : `${currentLen} chars`

  return (
    <div className={cn("space-y-3", className)} data-localized-field-id={baseId}>
      {/* Header: label + completion progress */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Languages className="w-4 h-4 text-muted-foreground" aria-hidden />
          <span className="text-sm font-medium text-foreground">{label}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground tabular-nums">
            {completeCount} / {locales.length} languages
          </span>
          <div className="w-24 h-1.5 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-[width] duration-300"
              style={{ width: `${progress}%` }}
              aria-hidden
            />
          </div>
        </div>
      </div>

      {description && (
        <p className="text-xs text-muted-foreground">{description}</p>
      )}

      {/* Segmented language control */}
      <div
        role="tablist"
        aria-label={`${label} language`}
        className="flex flex-wrap gap-1.5"
      >
        {locales.map((loc, idx) => {
          const isActive = loc.code === active
          const status = statuses[loc.code]
          const tone = statusTone[status]
          return (
            <button
              key={loc.code}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`${baseId}-panel`}
              onClick={() => setActive(loc.code)}
              title={`${loc.label} · ${tone.label}${
                idx < 9 ? ` · Alt+${idx + 1}` : ""
              }${loc.code === primaryLocale ? " · primary" : ""}`}
              className={cn(
                "group inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all",
                "border",
                isActive
                  ? "bg-background border-primary/40 shadow-sm ring-1 ring-primary/20"
                  : "bg-muted/40 border-border/60 hover:bg-muted/60 text-muted-foreground hover:text-foreground",
                !isActive && tone.ring && `ring-1 ${tone.ring}`,
              )}
            >
              <span aria-hidden className="text-base leading-none">
                {loc.flag}
              </span>
              <span className="uppercase tracking-wide">{loc.code}</span>
              <span
                aria-label={tone.label}
                className={cn(
                  "w-1.5 h-1.5 rounded-full transition-colors",
                  tone.dot,
                )}
              />
              {loc.code === primaryLocale && (
                <span className="text-[9px] font-semibold uppercase tracking-wider text-primary/70 px-1 rounded bg-primary/10">
                  Primary
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Active editor */}
      <div
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${active}`}
        className="space-y-1.5"
      >
        {singleLine ? (
          <Input
            value={currentText}
            onChange={(e) => setCurrent(e.target.value)}
            placeholder={
              placeholder ??
              `${activeLocale.label} (${activeLocale.code.toUpperCase()})`
            }
          />
        ) : (
          <Textarea
            value={currentText}
            onChange={(e) => setCurrent(e.target.value)}
            rows={rows}
            placeholder={
              placeholder ??
              `${activeLocale.label} (${activeLocale.code.toUpperCase()})`
            }
          />
        )}

        <div className="flex items-center justify-between gap-3 flex-wrap text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <span
              className={cn("w-1.5 h-1.5 rounded-full", statusTone[statuses[active]].dot)}
              aria-hidden
            />
            <span>
              <span className="font-medium text-foreground">
                {activeLocale.flag} {activeLocale.label}
              </span>
              <span className="mx-2 text-muted-foreground/50">·</span>
              <span className="tabular-nums">{activeHint}</span>
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-xs"
              onClick={copyFromPrimary}
              disabled={active === primaryLocale || !value[primaryLocale]}
              title={`Copy from ${primary.label}`}
            >
              <Copy className="w-3 h-3 mr-1" />
              Copy from {primary.code.toUpperCase()}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
              onClick={clearCurrent}
              disabled={currentLen === 0}
              title="Clear current locale"
            >
              <Eraser className="w-3 h-3 mr-1" />
              Clear
            </Button>
          </div>
        </div>
        <p className="text-[11px] text-muted-foreground/70">
          Tip: press{" "}
          <kbd className="px-1 py-0.5 rounded border border-border/60 bg-muted/40 text-[10px]">
            Alt
          </kbd>{" "}
          +{" "}
          <kbd className="px-1 py-0.5 rounded border border-border/60 bg-muted/40 text-[10px]">
            1–{locales.length}
          </kbd>{" "}
          to jump between languages.
        </p>
      </div>
    </div>
  )
}

/* Small status-overview component for quick reference in lists, if ever needed. */
export function LocalizedStatusDots({
  value,
  locales,
  partialThreshold = 20,
}: {
  value: LocalizedValue
  locales: LocaleOption[]
  partialThreshold?: number
}) {
  return (
    <div className="inline-flex items-center gap-1" aria-label="Translation status">
      {locales.map((loc) => {
        const s = statusFor(value[loc.code] || "", partialThreshold)
        const Icon =
          s === "complete" ? CheckCircle2 : s === "partial" ? CircleDot : Circle
        return (
          <span key={loc.code} className="inline-flex items-center gap-0.5" title={`${loc.label}: ${s}`}>
            <Icon
              className={cn(
                "w-3 h-3",
                s === "complete" && "text-emerald-500",
                s === "partial" && "text-amber-500",
                s === "empty" && "text-muted-foreground/40",
              )}
            />
          </span>
        )
      })}
    </div>
  )
}
