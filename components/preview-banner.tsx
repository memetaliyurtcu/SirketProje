import Link from "next/link"
import { Eye, X } from "lucide-react"

interface PreviewBannerProps {
  currentPath?: string
}

/**
 * Sticky top banner shown when `__preview` cookie is active.
 * Render only when `isInPreviewMode()` returns true (server component).
 */
export function PreviewBanner({ currentPath }: PreviewBannerProps) {
  const exitHref = `/api/preview/exit?redirect=${encodeURIComponent(currentPath ?? "/")}`

  return (
    <div
      role="banner"
      className="sticky top-0 z-50 flex items-center justify-between gap-3 bg-amber-500 px-4 py-2 text-sm font-medium text-amber-950"
    >
      <span className="flex items-center gap-2">
        <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
        Preview mode active — draft content is visible
      </span>
      <Link
        href={exitHref}
        className="flex items-center gap-1 rounded border border-amber-700 px-2 py-0.5 hover:bg-amber-600 transition-colors"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
        Exit preview
      </Link>
    </div>
  )
}
