"use client"

import dynamic from "next/dynamic"
import type { Value } from "@react-page/editor"

// Dynamic import for ReactPage editor in read-only mode
const ReactPageRenderer = dynamic(
    () => import("@/components/react-page-editor").then((mod) => mod.ReactPageRenderer),
    {
        ssr: false,
        loading: () => <div className="min-h-[100px] bg-muted/30 animate-pulse rounded-lg" />
    }
)

interface PageContentRendererProps {
    content: Value | null | undefined
    className?: string
}

export default function PageContentRenderer({ content, className }: PageContentRendererProps) {
    if (!content || !content.rows || content.rows.length === 0) {
        return null
    }

    return (
        <div className={className}>
            <ReactPageRenderer value={content as Value} />
        </div>
    )
}
