import { type NextRequest, NextResponse } from "next/server"
import { withEditorAuth, withAdminAuth, logAdminAction } from "@/lib/api-guard"
import { adminStorage } from "@/lib/admin"

export interface MediaFile {
  name: string
  path: string
  publicUrl: string
  size: number
  contentType: string
  updated: string
  metadata?: Record<string, string>
}

/**
 * GET /api/admin/media?folder=public&pageToken=...&limit=50
 *
 * Lists files in the given Firebase Storage folder.
 * Returns the next pageToken when more results are available.
 */
export const GET = withEditorAuth(async (request: NextRequest) => {
  const { searchParams } = request.nextUrl
  const folder = (searchParams.get("folder") ?? "public").replace(/^\/|\/$/g, "")
  const pageToken = searchParams.get("pageToken") ?? undefined
  const limit = Math.min(parseInt(searchParams.get("limit") ?? "50", 10), 200)

  const bucket = adminStorage.bucket()

  const [files, , nextQueryRaw] = await bucket.getFiles({
    prefix: folder ? `${folder}/` : "",
    maxResults: limit,
    pageToken,
    autoPaginate: false,
  })

  const items: MediaFile[] = files.map((file) => {
    const meta = file.metadata
    return {
      name: file.name.split("/").pop() ?? file.name,
      path: file.name,
      publicUrl: `https://storage.googleapis.com/${bucket.name}/${file.name}`,
      size: parseInt(String(meta.size ?? "0"), 10),
      contentType: String(meta.contentType ?? "application/octet-stream"),
      updated: String(meta.updated ?? ""),
      metadata: meta.metadata as Record<string, string> | undefined,
    }
  })

  const nextQuery = nextQueryRaw as { pageToken?: string } | undefined
  return NextResponse.json({
    files: items,
    nextPageToken: nextQuery?.pageToken ?? null,
    folder,
  })
})

/**
 * DELETE /api/admin/media
 * Body: { path: string }
 *
 * Deletes a file from Firebase Storage. Admin only.
 */
export const DELETE = withAdminAuth(async (request: NextRequest, { user }) => {
  const { path } = await request.json()

  if (!path || typeof path !== "string") {
    return NextResponse.json({ error: "path is required" }, { status: 400 })
  }

  // Prevent path traversal
  const normalised = path.replace(/\.\./g, "").replace(/^\//, "")

  try {
    const bucket = adminStorage.bucket()
    await bucket.file(normalised).delete()
    await logAdminAction(user, "delete", "mediaFile", normalised)
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: "File not found or deletion failed" }, { status: 404 })
  }
})
