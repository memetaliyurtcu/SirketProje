import { adminDb, isAdminInitialized } from "./admin"
import type { CustomTheme } from "./themes"

export interface SiteSettings {
  // Branding
  siteName: string
  siteDescription: string
  siteTagline: string
  logoUrl: string
  faviconUrl: string
  primaryColor: string

  // Contact
  contactEmail: string
  contactPhone: string
  address: string
  officeHours: string
  mapCoordinates: {
    lat: number
    lng: number
  }

  // Social Links
  socialLinks: {
    twitter?: string
    linkedin?: string
    facebook?: string
    instagram?: string
    youtube?: string
    github?: string
  }

  // SEO
  seo: {
    metaTitle: string
    metaDescription: string
    metaKeywords: string
    ogImage: string
    googleAnalyticsId: string
  }

  // Project Info
  project: {
    projectNumber: string
    projectTitle: string
    fundingProgram: string
    startDate: string
    endDate: string
    coordinator: string
    fundingAmount: string
  }

  // Features
  features: {
    enableComments: boolean
    enableNewsletter: boolean
    enableAnalytics: boolean
    enableContactForm: boolean
    maintenanceMode: boolean
    maintenanceMessage?: string
  }

  // Appearance
  appearance: {
    activeThemeId: string
    customThemes: CustomTheme[]
  }

  // Metadata
  updatedAt?: string
  updatedBy?: string
}

/**
 * Defaults for a fresh template install. Every field is overridable from
 * the admin Settings page (writes to Firestore `siteSettings/general`).
 *
 * Boot-time defaults can also be supplied via env vars — this lets a new
 * project ship a sensible identity before anyone logs into the CMS:
 *   NEXT_PUBLIC_SITE_NAME, NEXT_PUBLIC_SITE_DESCRIPTION,
 *   NEXT_PUBLIC_SITE_TAGLINE, NEXT_PUBLIC_CONTACT_EMAIL,
 *   NEXT_PUBLIC_PROJECT_TITLE, NEXT_PUBLIC_FUNDING_PROGRAM
 */
const env = (key: string, fallback: string): string =>
  (typeof process !== "undefined" && process.env[key]) || fallback

const defaultSettings: SiteSettings = {
  siteName: env("NEXT_PUBLIC_SITE_NAME", "Project Name"),
  siteDescription: env(
    "NEXT_PUBLIC_SITE_DESCRIPTION",
    "Short site description — replace from the admin Settings page."
  ),
  siteTagline: env("NEXT_PUBLIC_SITE_TAGLINE", "Project tagline"),
  logoUrl: "",
  faviconUrl: "",
  primaryColor: "#2563eb",
  contactEmail: env("NEXT_PUBLIC_CONTACT_EMAIL", "info@example.com"),
  contactPhone: "",
  address: "",
  officeHours: "Monday - Friday\n9:00 AM - 5:00 PM",
  mapCoordinates: {
    lat: 0,
    lng: 0,
  },
  socialLinks: {},
  seo: {
    metaTitle: "",
    metaDescription: "",
    metaKeywords: "",
    ogImage: "",
    googleAnalyticsId: "",
  },
  project: {
    projectNumber: "",
    projectTitle: env("NEXT_PUBLIC_PROJECT_TITLE", "Project Title"),
    fundingProgram: env("NEXT_PUBLIC_FUNDING_PROGRAM", "Erasmus+"),
    startDate: "",
    endDate: "",
    coordinator: "",
    fundingAmount: "",
  },
  features: {
    enableComments: false,
    enableNewsletter: false,
    enableAnalytics: true,
    enableContactForm: true,
    maintenanceMode: false,
    maintenanceMessage: "",
  },
  appearance: {
    activeThemeId: "forest",
    customThemes: [],
  },
}

/**
 * Fetch site settings from Firestore (server-side)
 * Falls back to default values for missing fields
 */
export async function getSiteSettings(): Promise<SiteSettings> {
  if (!isAdminInitialized()) return defaultSettings
  try {
    const doc = await adminDb.collection("siteSettings").doc("general").get()

    if (doc.exists) {
      const data = doc.data()

      // Convert Firestore Timestamp to string for serialization
      let updatedAt: string | undefined
      if (data?.updatedAt) {
        updatedAt = data.updatedAt.toDate?.() ? data.updatedAt.toDate().toISOString() : undefined
      }

      return {
        ...defaultSettings,
        ...data,
        updatedAt, // Override with serialized version
        // Ensure nested objects are properly merged
        mapCoordinates: {
          ...defaultSettings.mapCoordinates,
          ...(data?.mapCoordinates || {}),
        },
        socialLinks: {
          ...defaultSettings.socialLinks,
          ...(data?.socialLinks || {}),
        },
        seo: {
          ...defaultSettings.seo,
          ...(data?.seo || {}),
        },
        project: {
          ...defaultSettings.project,
          ...(data?.project || {}),
        },
        features: {
          ...defaultSettings.features,
          ...(data?.features || {}),
        },
        appearance: {
          ...defaultSettings.appearance,
          ...(data?.appearance || {}),
          customThemes: data?.appearance?.customThemes || [],
        },
      } as SiteSettings
    }

    return defaultSettings
  } catch (error) {
    console.error("Error fetching site settings:", error)
    return defaultSettings
  }
}

/**
 * Get default settings (for client components that can't use server fetch)
 */
export function getDefaultSettings(): SiteSettings {
  return defaultSettings
}
