import { type NextRequest, NextResponse } from "next/server"
import { adminDb, adminStorage } from "@/lib/admin"
import { FieldValue } from "firebase-admin/firestore"
import { recordAnalyticsEvent, checkRateLimit, hashIp, recordSystemLog } from "@/lib/analytics-server"

// Basic bot detection
function isLikelyBot(request: NextRequest): boolean {
  const userAgent = request.headers.get("user-agent") || ""
  const botPatterns = [/bot/i, /crawler/i, /spider/i, /scraper/i, /curl/i, /wget/i, /python/i, /java\//i]

  for (const pattern of botPatterns) {
    if (pattern.test(userAgent)) {
      return true
    }
  }

  return false
}

/**
 * GET /api/downloads/[id]/file
 * Proxies the file download from Firebase Storage with proper headers
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0] || "unknown"
    const hashedIp = hashIp(ip)

    // Rate limiting (10 downloads / min)
    const allowed = await checkRateLimit(`download_${hashedIp}`, 10, 60)
    
    if (!allowed) {
      await recordAnalyticsEvent({
        type: "download_click",
        downloadId: id,
        result: "blocked",
        ipHash: hashedIp
      })
      return new NextResponse("Too many download requests. Please wait.", { status: 429, headers: { "Content-Type": "text/plain" } })
    }

    // Basic bot detection
    if (isLikelyBot(request)) {
      await recordAnalyticsEvent({
        type: "download_click",
        downloadId: id,
        result: "blocked",
        ipHash: hashedIp,
        uaFamily: "Bot"
      })
      return new NextResponse("Automated downloads not allowed.", { status: 403, headers: { "Content-Type": "text/plain" } })
    }

    // Get download document from Firestore
    const downloadRef = adminDb.collection("downloads").doc(id)
    const downloadDoc = await downloadRef.get()

    if (!downloadDoc.exists) {
      return new NextResponse("Download not found.", { status: 404, headers: { "Content-Type": "text/plain" } })
    }

    const downloadData = downloadDoc.data()
    if (!downloadData) {
      return new NextResponse("Invalid download data.", { status: 500, headers: { "Content-Type": "text/plain" } })
    }

    // Check if download is published
    if (downloadData.status !== "published") {
      return new NextResponse("Download not available.", { status: 404, headers: { "Content-Type": "text/plain" } })
    }

    const storagePath = downloadData.storagePath
    const filePath = downloadData.filePath

    // If storagePath is a full URL, treat it like filePath (fetch directly)
    const isStorageUrl = storagePath && (storagePath.startsWith("http://") || storagePath.startsWith("https://"))
    const effectiveFilePath = filePath || (isStorageUrl ? storagePath : null)
    const effectiveStoragePath = isStorageUrl ? null : storagePath

    // If we have a direct URL, fetch and stream it
    if (!effectiveStoragePath && effectiveFilePath) {
      // Increment download counter
      await downloadRef.update({
        downloadCount: FieldValue.increment(1),
      })
      
      // Log download event
      await recordAnalyticsEvent({
        type: "download_click",
        downloadId: id,
        category: downloadData.category,
        language: downloadData.language,
        result: "success",
        ipHash: hashedIp,
        uaFamily: request.headers.get("user-agent")?.split("/")[0]
      })
      
      // Fetch the file from the URL server-side
      const fileResponse = await fetch(effectiveFilePath)
      if (!fileResponse.ok) {
        return new NextResponse("File not available.", { status: 404, headers: { "Content-Type": "text/plain" } })
      }
      
      const fileBuffer = await fileResponse.arrayBuffer()
      const contentType = fileResponse.headers.get("content-type") || "application/octet-stream"
      
      // Extract filename from URL or use title
      const urlPath = new URL(effectiveFilePath).pathname
      const originalName = decodeURIComponent(urlPath.split("/").pop() || "download")
      const fileName = downloadData.fileName || originalName
      
      return new NextResponse(fileBuffer, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Content-Disposition": `attachment; filename="${fileName}"`,
          "Content-Length": String(fileBuffer.byteLength),
          "Cache-Control": "no-cache",
        },
      })
    }
    
    if (!effectiveStoragePath) {
      return new NextResponse("No file available for this download.", { 
        status: 404,
        headers: { "Content-Type": "text/plain" }
      })
    }

    // Increment download counter atomically
    await downloadRef.update({
      downloadCount: FieldValue.increment(1),
    })

    // Log download event for analytics
    await recordAnalyticsEvent({
      type: "download_click",
      downloadId: id,
      category: downloadData.category,
      language: downloadData.language,
      result: "success",
      ipHash: hashedIp,
      uaFamily: request.headers.get("user-agent")?.split("/")[0]
    })

    // Stream the file from Firebase Storage
    const bucket = adminStorage.bucket()
    const file = bucket.file(effectiveStoragePath)

    // Get file metadata for content-type
    const [metadata] = await file.getMetadata()
    const contentType = metadata.contentType || "application/octet-stream"

    // Create a readable stream and convert to buffer
    const [fileBuffer] = await file.download()

    // Determine filename - use original filename or title
    const originalName = effectiveStoragePath.split("/").pop() || "download"
    const fileName = downloadData.fileName || originalName

    // Return file with download headers
    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Content-Length": String(fileBuffer.length),
        "Cache-Control": "no-cache",
      },
    })
  } catch (error) {
    console.error("File download error:", error)
    await recordSystemLog({
      level: "error",
      source: "api/downloads/file",
      message: error instanceof Error ? error.message : "File download failed",
      context: { error: String(error) }
    })
    return new NextResponse("Failed to download file.", { status: 500, headers: { "Content-Type": "text/plain" } })
  }
}
