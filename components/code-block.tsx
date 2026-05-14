"use client"

import { useState, useCallback } from "react"
import { Check, Copy } from "lucide-react"
import { cn } from "@/lib/utils"

// ── Types ─────────────────────────────────────────────────────────────────────

export interface CodeBlockData {
  code: string
  language: string
  filename?: string
  showLineNumbers?: boolean
}

// ── Viewer (public page renderer) ────────────────────────────────────────────

interface CodeBlockViewerProps {
  data: CodeBlockData
  className?: string
}

export function CodeBlockViewer({ data, className }: CodeBlockViewerProps) {
  const [copied, setCopied] = useState(false)

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(data.code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* ignore */ }
  }, [data.code])

  const lines = data.code.split("\n")

  return (
    <div className={cn("rounded-lg border border-border overflow-hidden text-sm", className)}>
      {/* Header bar */}
      <div className="flex items-center justify-between px-4 py-2 bg-muted border-b border-border">
        <div className="flex items-center gap-2">
          {data.filename && (
            <span className="font-mono text-xs text-muted-foreground">{data.filename}</span>
          )}
          {data.language && (
            <span className="text-xs px-1.5 py-0.5 rounded bg-background border border-border text-muted-foreground">
              {data.language}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => void copy()}
          aria-label="Copy code"
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          {copied ? (
            <><Check className="h-3 w-3 text-green-500" /> Copied</>
          ) : (
            <><Copy className="h-3 w-3" /> Copy</>
          )}
        </button>
      </div>

      {/* Code content */}
      <div className="overflow-x-auto bg-[#1e1e1e] text-[#d4d4d4]">
        <pre className="p-4 leading-relaxed">
          {data.showLineNumbers ? (
            <code>
              {lines.map((line, i) => (
                <span key={i} className="table-row">
                  <span className="table-cell pr-4 text-right select-none opacity-40 w-8 text-xs">
                    {i + 1}
                  </span>
                  <span className="table-cell">{line}</span>
                </span>
              ))}
            </code>
          ) : (
            <code>{data.code}</code>
          )}
        </pre>
      </div>
    </div>
  )
}

// ── Editor (admin form) ───────────────────────────────────────────────────────

const LANGUAGES = [
  "plaintext", "typescript", "javascript", "tsx", "jsx",
  "python", "bash", "shell", "json", "yaml", "markdown",
  "html", "css", "sql", "rust", "go", "java", "php", "ruby",
]

interface CodeBlockEditorProps {
  value: CodeBlockData
  onChange: (value: CodeBlockData) => void
  className?: string
}

export function CodeBlockEditor({ value, onChange, className }: CodeBlockEditorProps) {
  const update = (patch: Partial<CodeBlockData>) => onChange({ ...value, ...patch })

  return (
    <div className={cn("space-y-2", className)}>
      {/* Metadata row */}
      <div className="flex flex-wrap gap-2">
        <select
          value={value.language}
          onChange={(e) => update({ language: e.target.value })}
          className="text-xs rounded border border-border bg-background px-2 py-1 focus:outline-none focus-visible:ring-1"
        >
          {LANGUAGES.map((l) => (
            <option key={l} value={l}>{l}</option>
          ))}
        </select>

        <input
          type="text"
          value={value.filename ?? ""}
          onChange={(e) => update({ filename: e.target.value || undefined })}
          placeholder="filename.ts (optional)"
          className="flex-1 min-w-[140px] text-xs rounded border border-border bg-background px-2 py-1 focus:outline-none focus-visible:ring-1"
        />

        <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={value.showLineNumbers ?? false}
            onChange={(e) => update({ showLineNumbers: e.target.checked })}
            className="h-3 w-3"
          />
          Line numbers
        </label>
      </div>

      {/* Code textarea */}
      <textarea
        value={value.code}
        onChange={(e) => update({ code: e.target.value })}
        rows={14}
        spellCheck={false}
        className={cn(
          "w-full font-mono text-sm rounded border border-border",
          "bg-[#1e1e1e] text-[#d4d4d4] p-3 resize-y",
          "focus:outline-none focus-visible:ring-1 focus-visible:ring-ring",
        )}
        placeholder="Paste or type your code here…"
      />

      {/* Preview */}
      <details>
        <summary className="text-xs text-muted-foreground cursor-pointer select-none">Preview</summary>
        <div className="mt-2">
          <CodeBlockViewer data={value} />
        </div>
      </details>
    </div>
  )
}
