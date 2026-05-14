import type React from "react"
import type { Metadata } from "next"

import { ThemeProvider } from "@/components/theme-provider"
import { AnalyticsProvider } from "@/components/analytics-provider"
import { NextIntlClientProvider } from "next-intl"
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server"
import { notFound } from "next/navigation"
import { routing } from "@/i18n/routing"
import { GoogleAnalytics } from "@/components/google-analytics"
import { GdprCookieBanner } from "@/components/gdpr-cookie-banner"
import { getLocale as getLocaleDefinition } from "@/i18n/config"
import { getSiteSettings } from "@/lib/settings"
import { buildCustomThemeCSS, PRESET_PALETTES } from "@/lib/themes"
import "../globals.css"

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "Metadata" })

  // Base URL - use environment variable or default
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://example.com"

  // Generate alternate language URLs for hreflang
  const languages: Record<string, string> = {}
  for (const loc of routing.locales) {
    languages[loc] = `${baseUrl}/${loc}`
  }
  // Add x-default pointing to English
  languages["x-default"] = `${baseUrl}/en`

  return {
    title: {
      default: t("title"),
      template: `%s | ${t("siteName")}`,
    },
    description: t("description"),
    keywords: t("keywords")
      .split(",")
      .map((k: string) => k.trim()),
    authors: [{ name: "Project Consortium" }],
    alternates: {
      canonical: `${baseUrl}/${locale}`,
      languages,
      types: {
        "application/rss+xml": `${baseUrl}/feed.xml`,
      },
    },
    openGraph: {
      type: "website",
      locale: locale,
      siteName: t("siteName"),
      title: t("title"),
      description: t("description"),
    },
    twitter: {
      card: "summary_large_image",
      title: t("title"),
      description: t("description"),
    },
    icons: {
      icon: "/favicon.ico",
      apple: "/apple-touch-icon.png",
    },
  }
}

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params

  // Enable static rendering
  setRequestLocale(locale)

  // Ensure that the incoming `locale` is valid
  if (!routing.locales.includes(locale as (typeof routing.locales)[number])) {
    notFound()
  }

  // Providing all messages to the client
  // side is the easiest way to get started
  const messages = await getMessages()

  // Resolve text direction from the locale registry
  const dir = getLocaleDefinition(locale)?.dir ?? "ltr"

  // Resolve active theme
  const settings = await getSiteSettings()
  const { activeThemeId, customThemes } = settings.appearance
  const isPreset = PRESET_PALETTES.some((p) => p.id === activeThemeId)
  const themeClass = isPreset && activeThemeId !== "forest" ? `theme-${activeThemeId}` : ""
  const customTheme = !isPreset ? customThemes.find((t) => t.id === activeThemeId) : undefined

  return (
    <html lang={locale} dir={dir} className={themeClass || undefined} suppressHydrationWarning>
      {customTheme && (
        <head>
          <style dangerouslySetInnerHTML={{ __html: buildCustomThemeCSS(customTheme) }} />
        </head>
      )}
      <body className={`font-sans antialiased`} suppressHydrationWarning>
        <NextIntlClientProvider messages={messages}>
          <ThemeProvider>
            <AnalyticsProvider />
            <GoogleAnalytics />
            {children}
            <GdprCookieBanner />
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
