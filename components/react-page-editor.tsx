"use client"

import { useMemo } from "react"
import Editor from "@react-page/editor"
import type { Value } from "@react-page/editor"

// Official plugins
import slate from "@react-page/plugins-slate"
import image from "@react-page/plugins-image"
import spacer from "@react-page/plugins-spacer"
import divider from "@react-page/plugins-divider"
import video from "@react-page/plugins-video"

// Firebase Storage upload
import { uploadImage } from "@/lib/storage"

// Custom page-builder plugins
import { customPlugins } from "./react-page-plugins"

// Import editor styles
import "@react-page/editor/lib/index.css"
import "@react-page/plugins-slate/lib/index.css"
import "@react-page/plugins-image/lib/index.css"
import "@react-page/plugins-spacer/lib/index.css"
import "@react-page/plugins-video/lib/index.css"


export interface ReactPageEditorProps {
  value: Value | null
  onChange: (value: Value) => void
  readOnly?: boolean
}

// Custom slate configuration
const slatePlugin = slate((def) => ({
  ...def,
  plugins: {
    ...def.plugins,
    headings: {
      h1: def.plugins.headings.h1,
      h2: def.plugins.headings.h2,
      h3: def.plugins.headings.h3,
      h4: def.plugins.headings.h4,
      h5: def.plugins.headings.h5,
      h6: def.plugins.headings.h6,
    },
  },
}))

// Image plugin with Firebase Storage upload
const imagePlugin = {
  ...image,
  imageUpload: async (file: File) => {
    try {
      const url = await uploadImage(file, "page-images")
      return { url }
    } catch (error) {
      console.error("Error uploading image:", error)
      return { url: "/placeholder.svg" }
    }
  },
}


export default function ReactPageEditor({
  value,
  onChange,
  readOnly = false,
}: ReactPageEditorProps) {
  // Combine official + custom plugins
  const cellPlugins = useMemo(
    () => [
      // Official plugins
      slatePlugin,
      imagePlugin,
      spacer,
      divider,
      video,

      // Custom page-builder plugins
      ...customPlugins,
    ],
    []
  )

  return (
    <div className="react-page-editor">
      <Editor
        cellPlugins={cellPlugins}
        value={value}
        onChange={onChange}
        readOnly={readOnly}
        lang="en"
      />
      <style jsx global>{`
        .react-page-editor {
          min-height: 400px;
        }
        .react-page-editor .react-page-row {
          margin: 0;
        }
        .react-page-editor .react-page-cell {
          padding: 0;
        }
        /* Dark mode support */
        .dark .react-page-editor .react-page-editable {
          color: hsl(var(--foreground));
        }
        .dark .react-page-editor .react-page-plugins-content-slate-paragraph {
          color: hsl(var(--foreground));
        }
        /* Toolbar styling */
        .react-page-editor .MuiPaper-root {
          background-color: hsl(var(--card)) !important;
          color: hsl(var(--card-foreground)) !important;
        }
        .react-page-editor .MuiButton-root {
          color: hsl(var(--primary)) !important;
        }
        .react-page-editor .MuiIconButton-root {
          color: hsl(var(--foreground)) !important;
        }
        .react-page-editor .MuiTypography-root {
          color: hsl(var(--foreground)) !important;
        }
        .react-page-editor .MuiListItemText-root {
          color: hsl(var(--foreground)) !important;
        }
        /* Cell hover effects */
        .react-page-editor .react-page-cell-insert-new {
          background-color: hsl(var(--primary) / 0.1) !important;
        }
        /* Add button styling */
        .react-page-editor .react-page-cell-insert-new-icon {
          background-color: hsl(var(--primary)) !important;
        }
      `}</style>
    </div>
  )
}

// Helper function to get empty value
export function getEmptyEditorValue(): Value {
  return {
    id: crypto.randomUUID(),
    version: 1,
    rows: [],
  }
}

// Renderer component for displaying content (read-only)
export function ReactPageRenderer({ value }: { value: Value | null }) {
  const cellPlugins = useMemo(
    () => [
      slatePlugin,
      image,
      spacer,
      divider,
      video,
      ...customPlugins,
    ],
    []
  )

  if (!value) return null

  return (
    <div className="react-page-renderer">
      <Editor
        cellPlugins={cellPlugins}
        value={value}
        readOnly={true}
      />
    </div>
  )
}
