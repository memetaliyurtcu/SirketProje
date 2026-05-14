import { type NextRequest, NextResponse } from "next/server"
import { withEditorAuth, logAdminAction } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { FieldValue } from "firebase-admin/firestore"
import { revalidatePath } from "next/cache"
import type { SessionUser } from "@/lib/session"

type BulkAction = "delete" | "publish" | "unpublish"

interface CollectionConfig {
  revalidatePaths: string[]
}

const COLLECTION_CONFIG: Record<string, CollectionConfig> = {
  events: { revalidatePaths: ["/[locale]/events"] },
  publications: { revalidatePaths: ["/[locale]/publications"] },
  downloads: { revalidatePaths: ["/[locale]/downloads"] },
  partners: { revalidatePaths: ["/[locale]/partners"] },
  projectActivities: { revalidatePaths: ["/[locale]/project-activities"] },
  pages: { revalidatePaths: ["/"] },
}

const MAX_BULK_IDS = 100

/**
 * POST /api/admin/bulk
 * Body: { collection, action, ids }
 *
 * action "delete" requires admin role.
 * action "publish" / "unpublish" requires editor role (handled by withEditorAuth).
 */
export const POST = withEditorAuth(async (request: NextRequest, { user }) => {
  const body = await request.json()
  const { collection, action, ids } = body as {
    collection: string
    action: BulkAction
    ids: string[]
  }

  // --- validation ---
  if (!collection || typeof collection !== "string") {
    return NextResponse.json({ error: "collection is required" }, { status: 400 })
  }

  if (!COLLECTION_CONFIG[collection]) {
    return NextResponse.json({ error: `Unsupported collection: ${collection}` }, { status: 400 })
  }

  if (!action || !["delete", "publish", "unpublish"].includes(action)) {
    return NextResponse.json({ error: "action must be delete | publish | unpublish" }, { status: 400 })
  }

  if (!Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json({ error: "ids must be a non-empty array" }, { status: 400 })
  }

  if (ids.length > MAX_BULK_IDS) {
    return NextResponse.json({ error: `Cannot bulk-act on more than ${MAX_BULK_IDS} items at once` }, { status: 400 })
  }

  if (action === "delete" && user.role !== "admin") {
    return NextResponse.json({ error: "Bulk delete requires admin role" }, { status: 403 })
  }

  // --- execute in batches of 500 (Firestore limit) ---
  const colRef = adminDb.collection(collection)
  const errors: string[] = []
  let affected = 0

  for (let i = 0; i < ids.length; i += 500) {
    const chunk = ids.slice(i, i + 500)
    const batch = adminDb.batch()

    for (const id of chunk) {
      const ref = colRef.doc(id)
      if (action === "delete") {
        batch.delete(ref)
      } else {
        batch.update(ref, {
          status: action === "publish" ? "published" : "draft",
          updatedAt: FieldValue.serverTimestamp(),
        })
      }
    }

    try {
      await batch.commit()
      affected += chunk.length
    } catch (err) {
      errors.push(`Batch starting at index ${i}: ${String(err)}`)
    }
  }

  // Revalidate cache
  const { revalidatePaths } = COLLECTION_CONFIG[collection]
  for (const p of revalidatePaths) {
    revalidatePath(p, "page")
  }

  // Audit log
  await logAdminAction(user as SessionUser, `bulk_${action}`, collection, "multiple", {
    ids,
    affected,
    errors: errors.length > 0 ? errors : undefined,
  })

  if (errors.length > 0) {
    return NextResponse.json({ success: false, affected, errors }, { status: 207 })
  }

  return NextResponse.json({ success: true, affected })
})
