"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect, useCallback } from "react"

type ThemeMode = "light" | "dark" | "system"

interface UIContextType {
  theme: ThemeMode
  setTheme: (theme: ThemeMode) => void
  reducedMotion: boolean
  animationsEnabled: boolean
  setAnimationsEnabled: (enabled: boolean) => void
  effectiveTheme: "light" | "dark"
}

const UIContext = createContext<UIContextType>({
  theme: "system",
  setTheme: () => {},
  reducedMotion: false,
  animationsEnabled: true,
  setAnimationsEnabled: () => {},
  effectiveTheme: "light",
})

export function useUI() {
  return useContext(UIContext)
}

export function UIProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("system")
  const [reducedMotion, setReducedMotion] = useState(false)
  const [animationsEnabled, setAnimationsEnabledState] = useState(true)
  const [effectiveTheme, setEffectiveTheme] = useState<"light" | "dark">("light")

  // Check for reduced motion preference
  useEffect(() => {
    if (typeof window !== "undefined") {
      const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
      setReducedMotion(mediaQuery.matches)

      const handler = (e: MediaQueryListEvent) => {
        setReducedMotion(e.matches)
      }

      mediaQuery.addEventListener("change", handler)
      return () => mediaQuery.removeEventListener("change", handler)
    }
  }, [])

  // Calculate effective theme based on system preference
  useEffect(() => {
    if (typeof window !== "undefined") {
      const updateEffectiveTheme = () => {
        if (theme === "system") {
          const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches
          setEffectiveTheme(systemDark ? "dark" : "light")
        } else {
          setEffectiveTheme(theme)
        }
      }

      updateEffectiveTheme()

      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)")
      const handler = () => updateEffectiveTheme()
      mediaQuery.addEventListener("change", handler)
      return () => mediaQuery.removeEventListener("change", handler)
    }
  }, [theme])

  // Load theme preference from localStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("theme")
      if (stored && ["light", "dark", "system"].includes(stored)) {
        setThemeState(stored as ThemeMode)
      }

      const storedAnimations = localStorage.getItem("animations-enabled")
      if (storedAnimations !== null) {
        setAnimationsEnabledState(storedAnimations === "true")
      }
    }
  }, [])

  // Apply theme class to document
  useEffect(() => {
    if (typeof window !== "undefined") {
      document.documentElement.classList.remove("light", "dark")
      document.documentElement.classList.add(effectiveTheme)
    }
  }, [effectiveTheme])

  const setTheme = useCallback((newTheme: ThemeMode) => {
    setThemeState(newTheme)
    if (typeof window !== "undefined") {
      localStorage.setItem("theme", newTheme)
    }
  }, [])

  const setAnimationsEnabled = useCallback((enabled: boolean) => {
    setAnimationsEnabledState(enabled)
    if (typeof window !== "undefined") {
      localStorage.setItem("animations-enabled", String(enabled))
    }
  }, [])

  const value: UIContextType = {
    theme,
    setTheme,
    reducedMotion,
    animationsEnabled: animationsEnabled && !reducedMotion,
    setAnimationsEnabled,
    effectiveTheme,
  }

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>
}
