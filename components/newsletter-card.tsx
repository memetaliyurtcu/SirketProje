"use client"

import { Download, FileText } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { cn } from "@/lib/utils"

type LangCode = "en" | "de" | "it" | "tr"

const LANG_META: Record<LangCode, { label: string; flag: string }> = {
  en: { label: "English", flag: "ðŸ‡¬ðŸ‡§" },
  de: { label: "Deutsch", flag: "ðŸ‡©ðŸ‡ª" },
  it: { label: "Italiano", flag: "ðŸ‡®ðŸ‡¹" },
  tr: { label: "TÃ¼rkÃ§e", flag: "ðŸ‡¹ðŸ‡·" },
}

const LANG_ORDER: LangCode[] = ["en", "de", "it", "tr"]

// Tinted accent so each issue looks different in the grid.
const ISSUE_TINTS = [
  "from-emerald-500/10 to-teal-500/5 border-emerald-500/20",
  "from-blue-500/10 to-indigo-500/5 border-blue-500/20",
  "from-amber-500/10 to-orange-500/5 border-amber-500/20",
  "from-pink-500/10 to-rose-500/5 border-pink-500/20",
]

export interface NewsletterCardProps {
  issueNumber: number
  /** The visitor's active locale â€” decides which download is the primary CTA. */
  currentLocale: LangCode | string
  /** Languages that actually have a PDF on disk. */
  availableLangs?: LangCode[]
  labels: {
    title: string
    issue: string
    open: string
    preview?: string
    previewTitle?: string
    openInNewTab?: string
    loadingPreview?: string
    notAvailable: string
  }
}

function buildPdfUrl(lang: LangCode, issue: number) {
  return `/placeholder.svg`
}

export function NewsletterCard({
  issueNumber,
  currentLocale,
  availableLangs = ["en", "it", "tr"],
  labels,
}: NewsletterCardProps) {
  const primaryLang: LangCode = (availableLangs as string[]).includes(currentLocale)
    ? (currentLocale as LangCode)
    : availableLangs[0]

  const tint = ISSUE_TINTS[(issueNumber - 1) % ISSUE_TINTS.length]

  return (
    <Card className={cn("h-full border overflow-hidden", "bg-gradient-to-br", tint)}>
      <CardHeader className="pb-3">
        <div className="w-12 h-12 rounded-xl bg-background/80 backdrop-blur flex items-center justify-center mb-3 shadow-sm">
          <FileText className="w-6 h-6 text-primary" />
        </div>
        <h3 className="font-semibold text-foreground text-lg leading-tight">
          {labels.title} #{issueNumber}
        </h3>
        <p className="text-xs text-muted-foreground">
          {labels.issue} Â· PDF
        </p>
      </CardHeader>

      <CardContent className="pt-0 space-y-3">
        {/* Primary CTA â€” current locale */}
        <Button asChild className="w-full">
          <a
            href={buildPdfUrl(primaryLang, issueNumber)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Download className="w-4 h-4 mr-2" />
            {LANG_META[primaryLang].flag} {labels.open} Â· {LANG_META[primaryLang].label}
          </a>
        </Button>

        {/* Secondary links â€” other languages */}
        <ul className="space-y-1">
          {LANG_ORDER.filter((code) => code !== primaryLang).map((code) => {
            const enabled = availableLangs.includes(code)
            if (!enabled) {
              return (
                <li key={code}>
                  <span className="flex items-center gap-2 text-xs text-muted-foreground/70 italic py-1">
                    <span>{LANG_META[code].flag}</span>
                    <span>{LANG_META[code].label} â€” {labels.notAvailable}</span>
                  </span>
                </li>
              )
            }
            return (
              <li key={code}>
                <a
                  href={buildPdfUrl(code, issueNumber)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors py-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{LANG_META[code].flag}</span>
                  <span>{LANG_META[code].label}</span>
                </a>
              </li>
            )
          })}
        </ul>
      </CardContent>
    </Card>
  )
}
