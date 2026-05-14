import { NextRequest, NextResponse } from "next/server"
import { adminDb } from "@/lib/admin"
import { Timestamp } from "firebase-admin/firestore"
import { hashIp } from "@/lib/analytics-server"
import type { SearchResult } from "@/lib/types"

/** Fire-and-forget: record a search query for analytics. */
async function logSearchQuery(
  query: string,
  resultCount: number,
  ipHash: string,
): Promise<void> {
  try {
    await adminDb.collection("searchLogs").add({
      query,
      resultCount,
      ipHash,
      timestamp: Timestamp.now(),
    })
  } catch {
    // Silently drop log failures — don't affect search response
  }
}

export const dynamic = "force-dynamic"

/** Extract string from localized value or plain string */
function getString(value: unknown): string {
  if (!value) return ""
  if (typeof value === "string") return value
  if (typeof value === "object") {
    const obj = value as Record<string, string>
    return obj.en || Object.values(obj).find(v => typeof v === "string" && v.trim()) || ""
  }
  return String(value)
}

function calculateScore(
  text: string | undefined,
  searchQuery: string,
  field: "title" | "description" | "author" | "tag" | "location"
): number {
  if (!text) return 0
  const lowerText = text.toLowerCase()
  const lowerQuery = searchQuery.toLowerCase()

  if (!lowerText.includes(lowerQuery)) return 0

  const weights = { title: 10, description: 5, author: 4, tag: 3, location: 2 }
  let score = weights[field]

  if (lowerText === lowerQuery) score += 5
  if (lowerText.startsWith(lowerQuery)) score += 3
  if (new RegExp(`\\b${lowerQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i").test(text)) score += 2

  return score
}

function highlightMatch(text: string | undefined, query: string): string {
  if (!text) return ""
  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi")
  return text.substring(0, 150).replace(regex, "**$1**")
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const q = searchParams.get("q")?.trim()
    const typeFilter = searchParams.get("type")
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown"
    const ipHash = hashIp(ip)

    if (!q || q.length < 2) {
      return NextResponse.json({ success: true, data: [], counts: {} })
    }

    const lowerQ = q.toLowerCase()
    const results: SearchResult[] = []
    const counts: Record<string, number> = {
      "project-activity": 0, publication: 0, download: 0, partner: 0, event: 0, page: 0,
    }

    // Search project activities
    if (!typeFilter || typeFilter === "project-activity") {
      try {
        const snap = await adminDb.collection("projectActivities")
          .where("status", "==", "published").limit(50).get()

        snap.docs.forEach((doc) => {
          const data = doc.data()
          const title = getString(data.title)
          const desc = getString(data.description)
          let score = 0
          let matchedField = ""

          const ts = calculateScore(title, lowerQ, "title")
          if (ts > 0) { score += ts; matchedField = "title" }
          const ds = calculateScore(desc, lowerQ, "description")
          if (ds > 0) { score += ds; if (!matchedField) matchedField = "description" }
          const ls = calculateScore(data.location, lowerQ, "location")
          if (ls > 0) { score += ls; if (!matchedField) matchedField = "location" }

          if (score > 0) {
            counts["project-activity"]++
            results.push({
              id: doc.id, type: "project-activity", title, description: highlightMatch(desc, q),
              url: `/project-activity/${data.slug}`, score, matchedField,
            })
          }
        })
      } catch {}
    }

    // Search events
    if (!typeFilter || typeFilter === "event") {
      try {
        const snap = await adminDb.collection("events")
          .where("status", "==", "published").limit(50).get()

        snap.docs.forEach((doc) => {
          const data = doc.data()
          const title = getString(data.title)
          const desc = getString(data.description)
          let score = 0
          let matchedField = ""

          const ts = calculateScore(title, lowerQ, "title")
          if (ts > 0) { score += ts; matchedField = "title" }
          const ds = calculateScore(desc, lowerQ, "description")
          if (ds > 0) { score += ds; if (!matchedField) matchedField = "description" }
          const ls = calculateScore(data.location, lowerQ, "location")
          if (ls > 0) { score += ls; if (!matchedField) matchedField = "location" }

          if (score > 0) {
            counts.event++
            results.push({
              id: doc.id, type: "event", title, description: highlightMatch(desc, q),
              url: `/events/${data.slug}`, score, matchedField,
            })
          }
        })
      } catch {}
    }

    // Search downloads
    if (!typeFilter || typeFilter === "download") {
      try {
        const snap = await adminDb.collection("downloads")
          .where("status", "==", "published").limit(50).get()

        snap.docs.forEach((doc) => {
          const data = doc.data()
          const title = getString(data.title)
          const desc = getString(data.description)
          let score = 0
          let matchedField = ""

          const ts = calculateScore(title, lowerQ, "title")
          if (ts > 0) { score += ts; matchedField = "title" }
          const ds = calculateScore(desc, lowerQ, "description")
          if (ds > 0) { score += ds; if (!matchedField) matchedField = "description" }

          if (score > 0) {
            counts.download++
            results.push({
              id: doc.id, type: "download", title, description: highlightMatch(desc, q),
              url: `/deliverables`, score, matchedField,
            })
          }
        })
      } catch {}
    }

    // Search partners
    if (!typeFilter || typeFilter === "partner") {
      try {
        const snap = await adminDb.collection("partners")
          .where("status", "==", "published").limit(30).get()

        snap.docs.forEach((doc) => {
          const data = doc.data()
          const name = getString(data.name)
          const desc = getString(data.description)
          let score = 0
          let matchedField = ""

          const ns = calculateScore(name, lowerQ, "title")
          if (ns > 0) { score += ns; matchedField = "name" }
          const ds = calculateScore(desc, lowerQ, "description")
          if (ds > 0) { score += ds; if (!matchedField) matchedField = "description" }
          const cs = calculateScore(data.country, lowerQ, "location")
          if (cs > 0) { score += cs; if (!matchedField) matchedField = "country" }

          if (score > 0) {
            counts.partner++
            results.push({
              id: doc.id, type: "partner", title: name, description: highlightMatch(desc, q),
              url: `/partners`, score, matchedField,
            })
          }
        })
      } catch {}
    }

    // Search publications
    if (!typeFilter || typeFilter === "publication") {
      try {
        const snap = await adminDb.collection("publications")
          .where("status", "==", "published").limit(30).get()

        snap.docs.forEach((doc) => {
          const data = doc.data()
          const title = getString(data.title)
          const abstract = getString(data.abstract)
          let score = 0
          let matchedField = ""

          const ts = calculateScore(title, lowerQ, "title")
          if (ts > 0) { score += ts; matchedField = "title" }
          const as2 = calculateScore(abstract, lowerQ, "description")
          if (as2 > 0) { score += as2; if (!matchedField) matchedField = "abstract" }

          if (score > 0) {
            counts.publication++
            results.push({
              id: doc.id, type: "publication", title, description: highlightMatch(abstract, q),
              url: `/publications#${doc.id}`, score, matchedField,
            })
          }
        })
      } catch {}
    }

    results.sort((a, b) => (b.score || 0) - (a.score || 0))

    // Fire-and-forget — do not await so it doesn't slow the response
    void logSearchQuery(q, results.length, ipHash)

    return NextResponse.json({
      success: true,
      data: results.slice(0, 15),
      counts,
      totalResults: results.length,
    })
  } catch (error) {
    console.error("Search error:", error)
    return NextResponse.json({ success: false, error: "Search failed" }, { status: 500 })
  }
}
