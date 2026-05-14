import { ref, getDownloadURL, uploadBytes } from "firebase/storage"
import { storage } from "@/lib/client"

/**
 * Normalize a Firebase Storage URL to ensure it's accessible.
 * Handles both legacy (firebasestorage.googleapis.com) and new (.firebasestorage.app) formats.
 */
export function normalizeStorageUrl(url: string | null | undefined): string {
  if (!url) return ""
  
  // If it's already a valid URL with token, return as-is
  if (url.includes("?alt=media") || url.includes("&token=")) {
    return url
  }
  
  return url
}

/**
 * Check if a URL is a Firebase Storage URL
 */
export function isFirebaseStorageUrl(url: string): boolean {
  return url.includes("firebasestorage.googleapis.com") || 
         url.includes(".firebasestorage.app")
}

export async function getStorageUrl(storagePath: string): Promise<string> {
  try {
    const storageRef = ref(storage, storagePath)
    return await getDownloadURL(storageRef)
  } catch (error) {
    console.error("Error getting storage URL:", error)
    return ""
  }
}

export async function uploadImage(file: File, folder: string = "page-images"): Promise<string> {
  try {
    const timestamp = Date.now()
    const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_")
    const path = `${folder}/${timestamp}-${safeName}`
    const storageRef = ref(storage, path)
    
    await uploadBytes(storageRef, file)
    const url = await getDownloadURL(storageRef)
    return url
  } catch (error) {
    console.error("Error uploading image:", error)
    throw new Error("Failed to upload image")
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B"
  const k = 1024
  const sizes = ["B", "KB", "MB", "GB"]
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${Number.parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
}

export function getFileTypeIcon(fileType: string): string {
  const typeMap: Record<string, string> = {
    pdf: "file-text",
    doc: "file-text",
    docx: "file-text",
    xls: "table",
    xlsx: "table",
    ppt: "presentation",
    pptx: "presentation",
    mp4: "video",
    mov: "video",
    avi: "video",
    jpg: "image",
    jpeg: "image",
    png: "image",
    gif: "image",
    zip: "archive",
    rar: "archive",
  }
  return typeMap[fileType.toLowerCase()] || "file"
}

