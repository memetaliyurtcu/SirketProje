import { NextResponse } from "next/server"
import { withAdminAuth } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { generateEmbedding } from "@/lib/embeddings"
import { Timestamp } from "firebase-admin/firestore"

const COLLECTIONS = [
  { name: "events", titleField: "title", descField: "description", type: "event" },
  { name: "publications", titleField: "title", descField: "abstract", type: "publication" },
  { name: "projectActivities", titleField: "title", descField: "description", type: "project-activity" },
  { name: "pages", titleField: "title", descField: "description", type: "page" },
  { name: "partners", titleField: "name", descField: "description", type: "partner" },
] as const

/**
 * POST /api/admin/search/reindex
 *
 * Scans all content collections, generates text embeddings, and writes them
 * to the contentEmbeddings collection. Run this after bulk content changes.
 *
 * Supports both English and localised title/description fields (stored as
 * { en: "...", de: "..." } objects).
 */
export const POST = withAdminAuth(async () => {
  let indexed = 0
  let failed = 0

  for (const { name, titleField, descField, type } of COLLECTIONS) {
    const snap = await adminDb.collection(name).where("status", "==", "published").get()

    for (const doc of snap.docs) {
      const d = doc.data()

      // Resolve localised or plain string fields
      const title = resolveField(d[titleField])
      const description = resolveField(d[descField] ?? "")
      const text = [title, description].filter(Boolean).join("\n\n").trim()

      if (!text) continue

      try {
        const embedding = await generateEmbedding(text)

        const embDoc: Record<string, unknown> = {
          collection: name,
          documentId: doc.id,
          type,
          slug: d.slug as string | undefined ?? doc.id,
          title,
          description: description.slice(0, 500),
          embedding,
          indexedAt: Timestamp.now(),
        }

        // Also store locale-specific titles for display in results
        if (typeof d[titleField] === "object" && d[titleField] !== null) {
          for (const [locale, val] of Object.entries(d[titleField] as Record<string, string>)) {
            embDoc[`title_${locale}`] = val
          }
        }

        await adminDb.collection("contentEmbeddings").doc(`${name}_${doc.id}`).set(embDoc)
        indexed++
      } catch {
        failed++
      }
    }
  }

  return NextResponse.json({ indexed, failed })
})

function resolveField(value: unknown): string {
  if (typeof value === "string") return value
  if (typeof value === "object" && value !== null) {
    const obj = value as Record<string, string>
    return obj.en ?? Object.values(obj)[0] ?? ""
  }
  return ""
}
