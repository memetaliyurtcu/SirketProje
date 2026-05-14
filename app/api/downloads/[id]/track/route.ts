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

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0] || "unknown"
    const hashedIp = hashIp(ip)

    // Rate limiting (10 downloads / min)
    const allowed = await checkRateLimit(`download_${hashedIp}`, 10, 60)
    
    if (!allowed) {
      // Log blocked attempt
      await recordAnalyticsEvent({
        type: "download_click",
        downloadId: id,
        result: "blocked",
        ipHash: hashedIp
      })
      return NextResponse.json({ success: false, error: "Too many download requests. Please wait." }, { status: 429 })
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
      return NextResponse.json({ success: false, error: "Automated downloads not allowed" }, { status: 403 })
    }

    // Get download document from Firestore
    const downloadRef = adminDb.collection("downloads").doc(id)
    const downloadDoc = await downloadRef.get()

    if (!downloadDoc.exists) {
      return NextResponse.json({ success: false, error: "Download not found" }, { status: 404 })
    }

    const downloadData = downloadDoc.data()
    if (!downloadData) {
      return NextResponse.json({ success: false, error: "Invalid download data" }, { status: 500 })
    }

    // Check if download is published
    if (downloadData.status !== "published") {
      return NextResponse.json({ success: false, error: "Download not available" }, { status: 404 })
    }

    // Increment download counter atomically in "downloads" collection (Legacy/Frontend counter)
    await downloadRef.update({
      downloadCount: FieldValue.increment(1),
    })

    // Log download event for analytics (New System)
    await recordAnalyticsEvent({
      type: "download_click",
      downloadId: id,
      category: downloadData.category,
      language: downloadData.language,
      result: "success",
      ipHash: hashedIp,
      uaFamily: request.headers.get("user-agent")?.split("/")[0] // Simplified UA
    })

    // Generate a short-lived signed URL for the file
    // In production, you would use Firebase Storage signed URLs
    const storagePath = downloadData.storagePath
    if (storagePath) {
      try {
        const bucket = adminStorage.bucket()
        const file = bucket.file(storagePath)

        const [signedUrl] = await file.getSignedUrl({
          action: "read",
          expires: Date.now() + 5 * 60 * 1000, // 5 minutes
        })

        return NextResponse.json({
          success: true,
          downloadUrl: signedUrl,
          fileName: downloadData.title,
        })
      } catch (storageError) {
        console.error("Storage error:", storageError)
        // Return a mock response for demo purposes
        return NextResponse.json({
          success: true,
          message: "Download tracked successfully",
          // In production, this would be the actual download URL
        })
      }
    } else if (downloadData.filePath) {
      // Fallback to filePath if no storagePath (e.g. external URL)
      return NextResponse.json({
        success: true,
        downloadUrl: downloadData.filePath,
        fileName: downloadData.title,
      })
    }

    return NextResponse.json({
      success: true,
      message: "Download tracked successfully",
    })
  } catch (error) {
    console.error("Download tracking error:", error)
    await recordSystemLog({
        level: "error",
        source: "api/downloads/track",
        message: error instanceof Error ? error.message : "Download tracking failed",
        context: { error: String(error) }
    })
    return NextResponse.json({ success: false, error: "Failed to process download request" }, { status: 500 })
  }
}
