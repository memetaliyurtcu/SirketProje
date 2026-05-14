import { adminDb } from "@/lib/admin"
import { getSiteSettings } from "@/lib/settings"
import { DEFAULT_LOCALE } from "@/i18n/config"

export const dynamic = "force-dynamic"
export const revalidate = 3600

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function resolveLocalized(value: unknown, locale: string): string {
  if (typeof value === "string") return value
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>
    return String(obj[locale] ?? obj["en"] ?? "")
  }
  return ""
}

export async function GET() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://example.com"
  const locale = DEFAULT_LOCALE

  let siteName = "Project Site"
  let siteDescription = ""

  try {
    const settings = await getSiteSettings()
    siteName = settings.siteName || siteName
    siteDescription = settings.siteDescription || settings.siteTagline || ""
  } catch {
    // use defaults
  }

  type FeedItem = {
    title: string
    link: string
    description: string
    date: Date
  }
  const items: FeedItem[] = []

  try {
    const [eventsSnap, pubsSnap] = await Promise.all([
      adminDb
        .collection("events")
        .where("status", "==", "published")
        .orderBy("createdAt", "desc")
        .limit(20)
        .get(),
      adminDb
        .collection("publications")
        .where("status", "==", "published")
        .orderBy("createdAt", "desc")
        .limit(20)
        .get(),
    ])

    for (const doc of eventsSnap.docs) {
      const d = doc.data()
      if (!d.slug) continue
      items.push({
        title: resolveLocalized(d.title, locale) || "Untitled",
        link: `${siteUrl}/${locale}/events/${d.slug}`,
        description: (resolveLocalized(d.description, locale) || "").substring(0, 300),
        date: d.createdAt?.toDate?.() ?? new Date(),
      })
    }

    for (const doc of pubsSnap.docs) {
      const d = doc.data()
      if (!d.slug) continue
      items.push({
        title: resolveLocalized(d.title, locale) || "Untitled",
        link: `${siteUrl}/${locale}/publications/${d.slug}`,
        description: (resolveLocalized(d.abstract, locale) || "").substring(0, 300),
        date: d.createdAt?.toDate?.() ?? new Date(),
      })
    }
  } catch (err) {
    console.error("[feed.xml] failed to fetch content:", err)
  }

  items.sort((a, b) => b.date.getTime() - a.date.getTime())

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(siteName)}</title>
    <link>${siteUrl}/${locale}</link>
    <description>${escapeXml(siteDescription)}</description>
    <language>${locale}</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${siteUrl}/feed.xml" rel="self" type="application/rss+xml"/>
${items
  .map(
    (item) => `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(item.link)}</link>
      <description>${escapeXml(item.description)}</description>
      <pubDate>${item.date.toUTCString()}</pubDate>
      <guid isPermaLink="true">${escapeXml(item.link)}</guid>
    </item>`
  )
  .join("\n")}
  </channel>
</rss>`

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  })
}
