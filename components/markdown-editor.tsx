"use client"

import { useState, useCallback, useId } from "react"
import { cn } from "@/lib/utils"

// ---------------------------------------------------------------------------
// Minimal Markdown → HTML renderer (no external deps)
// Supports: headings, bold, italic, code, blockquote, lists, links, hr
// ---------------------------------------------------------------------------

function renderMarkdown(md: string): string {
  let html = md
    // Escape HTML entities first (prevent XSS in preview)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")

  // Fenced code blocks (``` ... ```)
  html = html.replace(/```[\w]*\n?([\s\S]*?)```/g, (_, code) => `<pre><code>${code.trim()}</code></pre>`)

  // Headings
  html = html
    .replace(/^###### (.+)$/gm, "<h6>$1</h6>")
    .replace(/^##### (.+)$/gm, "<h5>$1</h5>")
    .replace(/^#### (.+)$/gm, "<h4>$1</h4>")
    .replace(/^### (.+)$/gm, "<h3>$1</h3>")
    .replace(/^## (.+)$/gm, "<h2>$1</h2>")
    .replace(/^# (.+)$/gm, "<h1>$1</h1>")

  // Blockquote
  html = html.replace(/^&gt; (.+)$/gm, "<blockquote>$1</blockquote>")

  // Horizontal rule
  html = html.replace(/^---+$/gm, "<hr />")

  // Unordered lists (runs of "- item" lines)
  html = html.replace(/((?:^- .+\n?)+)/gm, (block) => {
    const items = block
      .trim()
      .split("\n")
      .map((l) => `<li>${l.replace(/^- /, "")}</li>`)
      .join("")
    return `<ul>${items}</ul>`
  })

  // Ordered lists (runs of "1. item" lines)
  html = html.replace(/((?:^\d+\. .+\n?)+)/gm, (block) => {
    const items = block
      .trim()
      .split("\n")
      .map((l) => `<li>${l.replace(/^\d+\. /, "")}</li>`)
      .join("")
    return `<ol>${items}</ol>`
  })

  // Inline code
  html = html.replace(/`([^`]+)`/g, "<code>$1</code>")

  // Bold + italic
  html = html
    .replace(/\*\*\*(.+?)\*\*\*/g, "<strong><em>$1</em></strong>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")

  // Links [text](url)
  html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')

  // Paragraphs (blank-line separated blocks not already wrapped in a block element)
  html = html.replace(/\n{2,}/g, "\n\n")
  html = html
    .split("\n\n")
    .map((block) => {
      const trimmed = block.trim()
      if (!trimmed) return ""
      if (/^<(h[1-6]|ul|ol|pre|blockquote|hr)/.test(trimmed)) return trimmed
      return `<p>${trimmed.replace(/\n/g, "<br />")}</p>`
    })
    .join("\n")

  return html
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

interface MarkdownEditorProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  rows?: number
  className?: string
  disabled?: boolean
}

type ViewMode = "write" | "preview" | "split"

export function MarkdownEditor({
  value,
  onChange,
  placeholder = "Write Markdown here…",
  rows = 16,
  className,
  disabled = false,
}: MarkdownEditorProps) {
  const [mode, setMode] = useState<ViewMode>("split")
  const id = useId()

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      onChange(e.target.value)
    },
    [onChange],
  )

  const tabClass = (m: ViewMode) =>
    cn(
      "px-3 py-1 text-xs rounded-t border-b-0 transition-colors",
      mode === m
        ? "bg-background border border-border text-foreground"
        : "text-muted-foreground hover:text-foreground",
    )

  return (
    <div className={cn("flex flex-col gap-0", className)}>
      {/* Toolbar */}
      <div className="flex items-center gap-1 border-b border-border pb-1 mb-0">
        <button type="button" onClick={() => setMode("write")} className={tabClass("write")}>
          Write
        </button>
        <button type="button" onClick={() => setMode("preview")} className={tabClass("preview")}>
          Preview
        </button>
        <button type="button" onClick={() => setMode("split")} className={tabClass("split")}>
          Split
        </button>
      </div>

      {/* Editor area */}
      <div
        className={cn(
          "border border-border rounded-b overflow-hidden",
          mode === "split" && "grid grid-cols-2 divide-x divide-border",
        )}
      >
        {/* Textarea */}
        {(mode === "write" || mode === "split") && (
          <textarea
            id={id}
            value={value}
            onChange={handleChange}
            placeholder={placeholder}
            rows={rows}
            disabled={disabled}
            className={cn(
              "w-full resize-y p-3 font-mono text-sm bg-background text-foreground",
              "focus:outline-none focus-visible:ring-1 focus-visible:ring-ring",
              "placeholder:text-muted-foreground",
              disabled && "opacity-50 cursor-not-allowed",
            )}
          />
        )}

        {/* Preview */}
        {(mode === "preview" || mode === "split") && (
          <div
            className="prose prose-sm dark:prose-invert max-w-none p-3 overflow-auto bg-muted/20"
            style={{ minHeight: `${rows * 1.5}rem` }}
            // The renderMarkdown function sanitises HTML entities before rendering —
            // the only injected HTML originates from our own controlled template strings.
            // eslint-disable-next-line react/no-danger
            dangerouslySetInnerHTML={{ __html: renderMarkdown(value) }}
          />
        )}
      </div>

      {/* Character count */}
      <p className="text-right text-xs text-muted-foreground mt-1">{value.length} chars</p>
    </div>
  )
}
