import { type NextRequest, NextResponse } from "next/server"
import { withEditorAuth } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"

export interface AssetUsageRef {
  collection: string
  id: string
  title: string
  editUrl: string
}

/**
 * GET /api/admin/upload/usage?path=<storagePath>
 *
 * Scans all content collections for documents that reference the given
 * Firebase Storage path. Useful for showing "this file is used by N
 * documents" before deleting an asset.
 */
export const GET = withEditorAuth(async (request: NextRequest) => {
  const storagePath = request.nextUrl.searchParams.get("path")
  if (!storagePath || storagePath.trim() === "") {
    return NextResponse.json({ error: "path query param is required" }, { status: 400 })
  }

  const refs: AssetUsageRef[] = []

  await Promise.all([
    // events — coverImage (string), gallery (array)
    searchScalar("events", "coverImage", storagePath, "title", "/admin/events", refs),
    searchArray("events", "gallery", storagePath, "title", "/admin/events", refs),

    // publications — pdfPath
    searchScalar("publications", "pdfPath", storagePath, "title", "/admin/publications", refs),

    // downloads — storagePath, filePath
    searchScalar("downloads", "storagePath", storagePath, "title", "/admin/downloads", refs),
    searchScalar("downloads", "filePath", storagePath, "title", "/admin/downloads", refs),

    // partners — logoPath, logoPathLight, logoPathDark
    searchScalar("partners", "logoPath", storagePath, "name", "/admin/partners", refs),
    searchScalar("partners", "logoPathLight", storagePath, "name", "/admin/partners", refs),
    searchScalar("partners", "logoPathDark", storagePath, "name", "/admin/partners", refs),

    // projectActivities — coverImage, gallery
    searchScalar("projectActivities", "coverImage", storagePath, "title", "/admin/project-activities", refs),
    searchArray("projectActivities", "gallery", storagePath, "title", "/admin/project-activities", refs),
  ])

  // Deduplicate (same doc could appear twice if it matches multiple fields)
  const seen = new Set<string>()
  const unique = refs.filter((r) => {
    const key = `${r.collection}/${r.id}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })

  return NextResponse.json({ path: storagePath, count: unique.length, refs: unique })
})

async function searchScalar(
  collectionName: string,
  field: string,
  value: string,
  titleField: string,
  baseEditUrl: string,
  out: AssetUsageRef[],
) {
  try {
    const snap = await adminDb
      .collection(collectionName)
      .where(field, "==", value)
      .select(titleField, "slug", "id")
      .get()

    for (const doc of snap.docs) {
      const data = doc.data()
      out.push({
        collection: collectionName,
        id: doc.id,
        title: (data[titleField] as string) || doc.id,
        editUrl: `${baseEditUrl}/${doc.id}`,
      })
    }
  } catch {
    // Field may not exist in this collection — ignore
  }
}

async function searchArray(
  collectionName: string,
  field: string,
  value: string,
  titleField: string,
  baseEditUrl: string,
  out: AssetUsageRef[],
) {
  try {
    const snap = await adminDb
      .collection(collectionName)
      .where(field, "array-contains", value)
      .select(titleField, "slug", "id")
      .get()

    for (const doc of snap.docs) {
      const data = doc.data()
      out.push({
        collection: collectionName,
        id: doc.id,
        title: (data[titleField] as string) || doc.id,
        editUrl: `${baseEditUrl}/${doc.id}`,
      })
    }
  } catch {
    // Field may not exist in this collection — ignore
  }
}
