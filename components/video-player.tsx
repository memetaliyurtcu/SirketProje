"use client"

import { useRef, useState, useCallback, useEffect } from "react"
import { Play, Volume2, VolumeX } from "lucide-react"
import { cn } from "@/lib/utils"

// ---------------------------------------------------------------------------
// URL detection
// ---------------------------------------------------------------------------

function detectVideoType(url: string): "youtube" | "vimeo" | "native" | null {
  if (!url) return null
  if (/youtu\.be\/|youtube\.com\/(watch|embed|shorts)/.test(url)) return "youtube"
  if (/vimeo\.com/.test(url)) return "vimeo"
  if (/\.(mp4|webm|ogg|mov)(\?|$)/i.test(url)) return "native"
  return null
}

function getYouTubeId(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/)
  return m?.[1] ?? null
}

function getVimeoId(url: string): string | null {
  const m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)
  return m?.[1] ?? null
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

export interface VideoPlayerProps {
  url: string
  title?: string
  /** Show native controls even for native video. Default: true. */
  controls?: boolean
  /** Autoplay (muted, for native video only). Default: false. */
  autoPlay?: boolean
  /** Loop (native video only). Default: false. */
  loop?: boolean
  /** Called when video starts playing. */
  onPlay?: () => void
  className?: string
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

/**
 * Universal video player supporting YouTube, Vimeo, and direct video files.
 *
 * For YouTube / Vimeo an iframe embed is used (no cookie variants for YouTube).
 * For native video files (.mp4, .webm, etc.) the HTML5 <video> element is used.
 */
export function VideoPlayer({
  url,
  title,
  controls = true,
  autoPlay = false,
  loop = false,
  onPlay,
  className,
}: VideoPlayerProps) {
  const [started, setStarted] = useState(autoPlay)
  const [muted, setMuted] = useState(autoPlay) // autoplay requires muted
  const videoRef = useRef<HTMLVideoElement>(null)

  const type = detectVideoType(url)

  const handleNativePlay = useCallback(() => {
    setStarted(true)
    onPlay?.()
  }, [onPlay])

  useEffect(() => {
    if (autoPlay && videoRef.current) {
      videoRef.current.muted = true
      void videoRef.current.play().catch(() => { /* autoplay blocked */ })
    }
  }, [autoPlay])

  if (!type) {
    return (
      <div className={cn("rounded border border-border p-4 text-sm text-muted-foreground", className)}>
        Unsupported video URL: {url}
      </div>
    )
  }

  // Embed for YouTube / Vimeo
  if (type === "youtube" || type === "vimeo") {
    const videoId = type === "youtube" ? getYouTubeId(url) : getVimeoId(url)
    if (!videoId) {
      return <div className={cn("text-sm text-destructive", className)}>Could not extract video ID from URL.</div>
    }

    const src =
      type === "youtube"
        ? `https://www.youtube-nocookie.com/embed/${videoId}?rel=0${autoPlay ? "&autoplay=1&mute=1" : ""}`
        : `https://player.vimeo.com/video/${videoId}?${autoPlay ? "autoplay=1&muted=1&" : ""}dnt=1`

    return (
      <div className={cn("relative aspect-video w-full overflow-hidden rounded-lg bg-black", className)}>
        {!started && !autoPlay ? (
          <button
            type="button"
            onClick={() => { setStarted(true); onPlay?.() }}
            aria-label={`Play ${title ?? "video"}`}
            className="absolute inset-0 flex items-center justify-center bg-black/60 hover:bg-black/40 transition-colors group"
          >
            <div className="h-16 w-16 rounded-full bg-white/90 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
              <Play className="h-7 w-7 text-black ml-1" fill="currentColor" />
            </div>
          </button>
        ) : (
          <iframe
            src={src}
            title={title ?? "Video"}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="absolute inset-0 h-full w-full border-0"
          />
        )}
      </div>
    )
  }

  // Native video
  return (
    <div className={cn("relative overflow-hidden rounded-lg bg-black", className)}>
      <video
        ref={videoRef}
        src={url}
        title={title}
        controls={controls}
        autoPlay={autoPlay}
        muted={muted}
        loop={loop}
        playsInline
        onPlay={handleNativePlay}
        className="w-full"
      />
      {autoPlay && (
        <button
          type="button"
          onClick={() => setMuted((v) => { if (videoRef.current) videoRef.current.muted = !v; return !v })}
          aria-label={muted ? "Unmute" : "Mute"}
          className="absolute bottom-3 right-3 rounded-full bg-black/60 p-1.5 text-white hover:bg-black/80 transition-colors"
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      )}
    </div>
  )
}
