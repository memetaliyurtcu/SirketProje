"use client"

import { useState } from "react"
import { Download, Loader2, Check, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"

interface DownloadButtonProps {
  downloadId: string
  fileName: string
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link"
  size?: "default" | "sm" | "lg" | "icon"
  className?: string
  children?: React.ReactNode
}

export default function DownloadButton({
  downloadId,
  fileName,
  variant = "outline",
  size = "sm",
  className,
  children,
}: DownloadButtonProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle")

  const handleDownload = async () => {
    setIsLoading(true)
    setStatus("idle")

    try {

      // Call the track API endpoint
      const response = await fetch(`/api/downloads/${downloadId}/track`, {
        method: "POST",
      })

      const data = await response.json()

      if (response.ok && data.success) {
        setStatus("success")

        // If API returns a download URL, trigger the download
        if (data.downloadUrl) {
          // Use the server-side file proxy endpoint for actual download
          // This bypasses CORS issues and sets proper Content-Disposition headers
          const link = document.createElement("a")
          link.href = `/api/downloads/${downloadId}/file`
          link.download = fileName
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)
        } else {
          // No URL available - show message
          console.log("Download tracked, but no file URL available")
        }

        // Reset status after 2 seconds
        setTimeout(() => setStatus("idle"), 2000)
      } else {
        setStatus("error")
        console.error("Download error:", data.error)
        setTimeout(() => setStatus("idle"), 3000)
      }
    } catch (error) {
      console.error("Download error:", error)
      setStatus("error")
      setTimeout(() => setStatus("idle"), 3000)
    } finally {
      setIsLoading(false)
    }
  }

  const getIcon = () => {
    if (isLoading) return <Loader2 className="w-4 h-4 animate-spin" />
    if (status === "success") return <Check className="w-4 h-4 text-green-500" />
    if (status === "error") return <AlertCircle className="w-4 h-4 text-destructive" />
    return <Download className="w-4 h-4" />
  }

  return (
    <Button
      variant={status === "success" ? "outline" : status === "error" ? "outline" : variant}
      size={size}
      onClick={handleDownload}
      disabled={isLoading}
      className={`${status === "success" ? "border-green-500/50" : status === "error" ? "border-destructive/50" : ""} ${className || ""}`}
    >
      {getIcon()}
      {children || <span className="sr-only">Download {fileName}</span>}
    </Button>
  )
}

