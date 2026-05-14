"use client"

import type React from "react"
import { createContext, useContext, useState, useCallback, useEffect } from "react"

export type SupportedLanguage = "en" | "de" | "tr" | "it"

interface I18nContextType {
  language: SupportedLanguage
  setLanguage: (lang: SupportedLanguage) => void
  supportedLanguages: { code: SupportedLanguage; name: string }[]
}

const supportedLanguages: { code: SupportedLanguage; name: string }[] = [
  { code: "en", name: "English" },
  { code: "de", name: "Deutsch" },
  { code: "tr", name: "Türkçe" },
  { code: "it", name: "Italiano" },
]

const I18nContext = createContext<I18nContextType>({
  language: "en",
  setLanguage: () => {},
  supportedLanguages,
})

export function useI18n() {
  return useContext(I18nContext)
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<SupportedLanguage>("en")

  // Load language preference from localStorage on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("preferred-language")
      if (stored && supportedLanguages.some((l) => l.code === stored)) {
        setLanguageState(stored as SupportedLanguage)
      } else {
        // Detect browser language
        const browserLang = navigator.language.split("-")[0]
        if (supportedLanguages.some((l) => l.code === browserLang)) {
          setLanguageState(browserLang as SupportedLanguage)
        }
      }
    }
  }, [])

  const setLanguage = useCallback((lang: SupportedLanguage) => {
    setLanguageState(lang)
    if (typeof window !== "undefined") {
      localStorage.setItem("preferred-language", lang)
    }
  }, [])

  const value: I18nContextType = {
    language,
    setLanguage,
    supportedLanguages,
  }

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
