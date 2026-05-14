"use client"

import type { CSSProperties } from "react"
import type { CustomTheme } from "@/lib/themes"

interface Props {
  /** Either a full CustomTheme (uses light tokens) or a token map directly */
  theme?: CustomTheme
  tokens?: Record<string, string>
  label?: string
}

/**
 * Renders a small preview card showing Button, Badge, Input, and a card
 * surface with text — all scoped to the supplied CSS token overrides.
 */
export function ThemeComponentPreview({ theme, tokens, label }: Props) {
  const vars = tokens ?? theme?.light ?? {}

  const style = Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, v])) as CSSProperties

  return (
    <div
      className="rounded-lg border p-4 space-y-3 text-sm"
      style={{
        ...style,
        background: "var(--background)",
        borderColor: "var(--border)",
        color: "var(--foreground)",
      }}
    >
      {label && <p className="font-semibold text-xs uppercase tracking-wide opacity-60">{label}</p>}

      {/* Button row */}
      <div className="flex items-center gap-2 flex-wrap">
        <button
          className="rounded-md px-3 py-1.5 text-xs font-medium"
          style={{
            background: "var(--primary)",
            color: "var(--primary-foreground)",
          }}
        >
          Primary
        </button>
        <button
          className="rounded-md px-3 py-1.5 text-xs font-medium"
          style={{
            background: "var(--secondary)",
            color: "var(--secondary-foreground)",
          }}
        >
          Secondary
        </button>
        <button
          className="rounded-md px-3 py-1.5 text-xs font-medium border"
          style={{
            background: "transparent",
            borderColor: "var(--border)",
            color: "var(--foreground)",
          }}
        >
          Outline
        </button>
      </div>

      {/* Badge row */}
      <div className="flex items-center gap-2 flex-wrap">
        <span
          className="rounded-full px-2 py-0.5 text-xs font-medium"
          style={{
            background: "var(--primary)",
            color: "var(--primary-foreground)",
          }}
        >
          Badge
        </span>
        <span
          className="rounded-full px-2 py-0.5 text-xs font-medium"
          style={{
            background: "var(--accent)",
            color: "var(--accent-foreground)",
          }}
        >
          Accent
        </span>
        <span
          className="rounded-full px-2 py-0.5 text-xs font-medium"
          style={{
            background: "var(--muted)",
            color: "var(--muted-foreground)",
          }}
        >
          Muted
        </span>
      </div>

      {/* Input */}
      <input
        readOnly
        value="Input field preview"
        className="w-full rounded-md px-3 py-1.5 text-xs outline-none"
        style={{
          background: "var(--background)",
          border: "1px solid var(--input)",
          color: "var(--foreground)",
        }}
      />

      {/* Mini card */}
      <div
        className="rounded-md p-3 space-y-1"
        style={{
          background: "var(--card)",
          border: "1px solid var(--border)",
          color: "var(--card-foreground)",
        }}
      >
        <p className="font-semibold text-xs">Card title</p>
        <p className="text-xs opacity-70">Card description text sample</p>
      </div>

      {/* Swatch strip */}
      <div className="flex gap-1.5">
        {[
          "var(--primary)",
          "var(--accent)",
          "var(--secondary)",
          "var(--muted)",
          "var(--border)",
        ].map((c, i) => (
          <div key={i} className="h-4 flex-1 rounded" style={{ background: c }} />
        ))}
      </div>
    </div>
  )
}
