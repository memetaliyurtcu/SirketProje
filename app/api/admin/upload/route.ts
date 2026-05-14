import { NextResponse } from "next/server"
import { withEditorAuth, logAdminAction } from "@/lib/api-guard"
import { adminStorage, adminDb } from "@/lib/admin"
import { Timestamp } from "firebase-admin/firestore"

// Allowed MIME types and their expected file extensions
const ALLOWED_TYPES: Record<string, string[]> = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/gif": [".gif"],
  "image/webp": [".webp"],
  "image/svg+xml": [".svg"],
  "image/avif": [".avif"],
  "video/mp4": [".mp4"],
  "video/webm": [".webm"],
  "video/ogg": [".ogv", ".ogg"],
  "video/quicktime": [".mov"],
  "application/pdf": [".pdf"],
  "application/msword": [".doc"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
  "application/vnd.ms-excel": [".xls"],
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
  "application/vnd.ms-powerpoint": [".ppt"],
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": [".pptx"],
  "text/plain": [".txt"],
  "text/csv": [".csv"],
  "application/zip": [".zip"],
}

// POST /api/admin/upload - Upload file to Firebase Storage (editor+)
export const POST = withEditorAuth(async (request, { user }) => {
  const formData = await request.formData()
  const file = formData.get("file") as File
  const folder = (formData.get("folder") as string) || "public"

  if (!file) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 })
  }

  // Validate MIME type against allowlist
  if (!ALLOWED_TYPES[file.type]) {
    return NextResponse.json({ error: `File type "${file.type}" is not allowed` }, { status: 400 })
  }

  // Validate extension matches declared MIME type
  const ext = ("." + file.name.split(".").pop()!.toLowerCase()) as string
  const allowedExts = ALLOWED_TYPES[file.type]
  if (!allowedExts.includes(ext)) {
    return NextResponse.json(
      { error: `File extension "${ext}" does not match type "${file.type}"` },
      { status: 400 },
    )
  }

  // Validate file size (max 50MB)
  if (file.size > 50 * 1024 * 1024) {
    return NextResponse.json({ error: "File size exceeds 50MB limit" }, { status: 400 })
  }

  try {
    const bucket = adminStorage.bucket()
    const fileName = `${folder}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`

    const buffer = Buffer.from(await file.arrayBuffer())
    const fileRef = bucket.file(fileName)

    await fileRef.save(buffer, {
      metadata: {
        contentType: file.type,
        metadata: {
          uploadedBy: user.uid,
          originalName: file.name,
        },
      },
    })

    // Make the file publicly accessible
    await fileRef.makePublic()

    const publicUrl = `https://storage.googleapis.com/${bucket.name}/${fileName}`

    // Catalogue the upload in mediaAssets for the media library
    const assetId = fileName.replace(/\//g, "__")
    await adminDb.collection("mediaAssets").doc(assetId).set({
      path: fileName,
      url: publicUrl,
      originalName: file.name,
      size: file.size,
      mimeType: file.type,
      folder,
      uploadedBy: user.uid,
      uploadedAt: Timestamp.now(),
    })

    await logAdminAction(user, "upload", "file", fileName, {
      originalName: file.name,
      size: file.size,
      type: file.type,
    })

    return NextResponse.json({
      success: true,
      url: publicUrl,
      path: fileName,
      size: file.size,
      type: file.type,
    })
  } catch (error) {
    console.error("Upload error:", error)
    return NextResponse.json({ error: "Failed to upload file" }, { status: 500 })
  }
})
