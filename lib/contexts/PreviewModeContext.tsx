"use client"

import type React from "react"
import { createContext, useContext, useState, useCallback } from "react"

interface PreviewModeContextType {
  isPreviewMode: boolean
  enablePreview: () => void
  disablePreview: () => void
  togglePreview: () => void
}

const PreviewModeContext = createContext<PreviewModeContextType>({
  isPreviewMode: false,
  enablePreview: () => {},
  disablePreview: () => {},
  togglePreview: () => {},
})

export function usePreviewMode() {
  return useContext(PreviewModeContext)
}

export function PreviewModeProvider({ children }: { children: React.ReactNode }) {
  const [isPreviewMode, setIsPreviewMode] = useState(false)

  const enablePreview = useCallback(() => {
    setIsPreviewMode(true)
  }, [])

  const disablePreview = useCallback(() => {
    setIsPreviewMode(false)
  }, [])

  const togglePreview = useCallback(() => {
    setIsPreviewMode((prev) => !prev)
  }, [])

  const value: PreviewModeContextType = {
    isPreviewMode,
    enablePreview,
    disablePreview,
    togglePreview,
  }

  return <PreviewModeContext.Provider value={value}>{children}</PreviewModeContext.Provider>
}
