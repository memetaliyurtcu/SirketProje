"use client"

import { useRef, useState } from "react"
import { Sparkles, Loader2, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"
import type { QuillEditorRef } from "./quill-editor"

type WriteInstruction = "improve" | "shorten" | "lengthen" | "simplify" | "professional" | "friendly"

const ACTIONS: { value: WriteInstruction; label: string }[] = [
  { value: "improve", label: "Improve writing" },
  { value: "shorten", label: "Make shorter" },
  { value: "lengthen", label: "Make longer" },
  { value: "simplify", label: "Simplify language" },
  { value: "professional", label: "Professional tone" },
  { value: "friendly", label: "Friendly tone" },
]

interface QuillAIToolbarProps {
  editorRef: React.RefObject<QuillEditorRef | null>
  className?: string
}

/**
 * AI writing assistant panel rendered below a QuillEditor.
 *
 * Usage:
 *   const editorRef = useRef<QuillEditorRef>(null)
 *   <QuillEditor ref={editorRef} ... />
 *   <QuillAIToolbar editorRef={editorRef} />
 */
export function QuillAIToolbar({ editorRef, className }: QuillAIToolbarProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [suggestion, setSuggestion] = useState<string | null>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const runAction = async (instruction: WriteInstruction) => {
    setOpen(false)
    setError(null)
    setSuggestion(null)

    const content = editorRef.current?.getContent()
    if (!content || content.replace(/<[^>]+>/g, "").trim().length === 0) {
      setError("The editor is empty — write some content first.")
      return
    }

    setLoading(true)
    try {
      const res = await fetch("/api/admin/ai/write", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: content.replace(/<[^>]+>/g, " "), instruction }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError((data.error as string) || "AI request failed.")
        return
      }

      setSuggestion(data.result as string)
    } catch {
      setError("Network error — please try again.")
    } finally {
      setLoading(false)
    }
  }

  const applySuggestion = () => {
    if (!suggestion || !editorRef.current) return
    // Replace editor content with the AI suggestion (wrapped in a paragraph)
    editorRef.current.setContent(`<p>${suggestion.replace(/\n\n/g, "</p><p>").replace(/\n/g, "<br>")}</p>`)
    setSuggestion(null)
  }

  return (
    <div className={cn("mt-1 border border-border rounded p-2 bg-muted/30", className)}>
      <div className="flex items-center gap-2">
        <Sparkles className="h-3.5 w-3.5 text-violet-500 shrink-0" aria-hidden />
        <span className="text-xs font-medium text-muted-foreground">AI Assist</span>

        <div className="relative ml-auto">
          <button
            type="button"
            disabled={loading}
            onClick={() => setOpen((v) => !v)}
            className={cn(
              "flex items-center gap-1 text-xs px-2.5 py-1 rounded border border-border",
              "bg-background hover:bg-muted transition-colors",
              loading && "opacity-60 cursor-not-allowed",
            )}
          >
            {loading ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Sparkles className="h-3 w-3 text-violet-500" />
            )}
            {loading ? "Working…" : "Improve with AI"}
            {!loading && <ChevronDown className="h-3 w-3 opacity-60" />}
          </button>

          {open && (
            <div
              ref={dropdownRef}
              className="absolute right-0 top-full mt-1 z-50 w-44 rounded-md border border-border bg-popover shadow-md py-1"
            >
              {ACTIONS.map((a) => (
                <button
                  key={a.value}
                  type="button"
                  onClick={() => runAction(a.value)}
                  className="w-full text-left px-3 py-1.5 text-xs hover:bg-muted transition-colors"
                >
                  {a.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {error && (
        <p className="mt-1.5 text-xs text-destructive">{error}</p>
      )}

      {suggestion && (
        <div className="mt-2 space-y-1.5">
          <p className="text-xs text-muted-foreground font-medium">AI suggestion:</p>
          <div className="text-xs rounded border border-border bg-background p-2 max-h-32 overflow-y-auto whitespace-pre-wrap">
            {suggestion}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={applySuggestion}
              className="text-xs px-2.5 py-1 rounded bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              Apply
            </button>
            <button
              type="button"
              onClick={() => setSuggestion(null)}
              className="text-xs px-2.5 py-1 rounded border border-border hover:bg-muted transition-colors"
            >
              Discard
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
