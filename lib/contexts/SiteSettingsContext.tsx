"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect } from "react"
import { doc, getDoc } from "firebase/firestore"
import { db } from "@/lib/client"
import type { SiteSettings } from "@/lib/types"

interface SiteSettingsContextType {
  settings: SiteSettings | null
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
}

const defaultSettings: SiteSettings = {
  address: "",
  email: "",
  phone: "",
  socialLinks: [],
  sponsorLogos: [],
  footerLinks: [],
}

const SiteSettingsContext = createContext<SiteSettingsContextType>({
  settings: defaultSettings,
  loading: true,
  error: null,
  refetch: async () => {},
})

export function useSiteSettings() {
  return useContext(SiteSettingsContext)
}

export function SiteSettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchSettings = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const settingsRef = doc(db, "settings", "site")
      const settingsDoc = await getDoc(settingsRef)
      
      if (settingsDoc.exists()) {
        setSettings(settingsDoc.data() as SiteSettings)
      } else {
        setSettings(defaultSettings)
      }
    } catch (err) {
      console.error("Error fetching site settings:", err)
      setError("Failed to load site settings")
      setSettings(defaultSettings)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSettings()
  }, [])

  const value: SiteSettingsContextType = {
    settings,
    loading,
    error,
    refetch: fetchSettings,
  }

  return <SiteSettingsContext.Provider value={value}>{children}</SiteSettingsContext.Provider>
}
