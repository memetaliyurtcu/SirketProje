"use client"

import { useRef, useCallback, useState } from "react"
import { cn } from "@/lib/utils"

export interface FocalPoint {
  x: number // 0–100 (percentage from left)
  y: number // 0–100 (percentage from top)
}

interface FocalPointSelectorProps {
  imageUrl: string
  value: FocalPoint
  onChange: (point: FocalPoint) => void
  className?: string
  disabled?: boolean
}

/**
 * Click-to-set focal point selector overlaid on an image.
 *
 * Usage:
 *   <FocalPointSelector
 *     imageUrl={storagePath ? publicUrl : ""}
 *     value={focalPoint}
 *     onChange={setFocalPoint}
 *   />
 *
 * The focal point coordinates are stored as percentages (0–100) so they
 * remain valid regardless of the rendered image size. Apply them in CSS:
 *   object-position: `${point.x}% ${point.y}%`
 */
export function FocalPointSelector({
  imageUrl,
  value,
  onChange,
  className,
  disabled = false,
}: FocalPointSelectorProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState(false)

  const updatePoint = useCallback(
    (e: React.MouseEvent | React.TouchEvent) => {
      if (disabled || !containerRef.current) return
      const rect = containerRef.current.getBoundingClientRect()

      let clientX: number
      let clientY: number

      if ("touches" in e) {
        clientX = e.touches[0].clientX
        clientY = e.touches[0].clientY
      } else {
        clientX = e.clientX
        clientY = e.clientY
      }

      const x = Math.round(Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100)))
      const y = Math.round(Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100)))
      onChange({ x, y })
    },
    [disabled, onChange],
  )

  if (!imageUrl) {
    return (
      <div className={cn("rounded border border-dashed border-border p-4 text-xs text-muted-foreground text-center", className)}>
        Upload an image first to set the focal point.
      </div>
    )
  }

  return (
    <div className={cn("space-y-1", className)}>
      <p className="text-xs text-muted-foreground">
        Click on the image to set the focal point (shown as a circle). Current:{" "}
        <span className="font-mono">{value.x}%, {value.y}%</span>
      </p>

      <div
        ref={containerRef}
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label="Set focal point by clicking on the image"
        className={cn(
          "relative overflow-hidden rounded border border-border select-none",
          disabled ? "opacity-60 cursor-not-allowed" : dragging ? "cursor-crosshair" : "cursor-crosshair",
        )}
        onMouseDown={(e) => { setDragging(true); updatePoint(e) }}
        onMouseMove={(e) => { if (dragging) updatePoint(e) }}
        onMouseUp={() => setDragging(false)}
        onMouseLeave={() => setDragging(false)}
        onTouchStart={(e) => { setDragging(true); updatePoint(e) }}
        onTouchMove={(e) => { if (dragging) updatePoint(e) }}
        onTouchEnd={() => setDragging(false)}
        onKeyDown={(e) => {
          if (disabled) return
          const STEP = 5
          const { x, y } = value
          if (e.key === "ArrowLeft") onChange({ x: Math.max(0, x - STEP), y })
          else if (e.key === "ArrowRight") onChange({ x: Math.min(100, x + STEP), y })
          else if (e.key === "ArrowUp") onChange({ x, y: Math.max(0, y - STEP) })
          else if (e.key === "ArrowDown") onChange({ x, y: Math.min(100, y + STEP) })
        }}
      >
        {/* Image */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt="Focal point preview"
          draggable={false}
          className="w-full h-auto max-h-64 object-cover pointer-events-none"
          style={{ objectPosition: `${value.x}% ${value.y}%` }}
        />

        {/* Grid overlay */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: [
              "linear-gradient(rgba(255,255,255,0.15) 1px, transparent 1px)",
              "linear-gradient(90deg, rgba(255,255,255,0.15) 1px, transparent 1px)",
            ].join(","),
            backgroundSize: "25% 25%",
          }}
        />

        {/* Focal point crosshair */}
        <div
          className="absolute pointer-events-none"
          style={{ left: `${value.x}%`, top: `${value.y}%`, transform: "translate(-50%, -50%)" }}
        >
          {/* Outer ring */}
          <div className="h-8 w-8 rounded-full border-2 border-white shadow-lg flex items-center justify-center">
            {/* Inner dot */}
            <div className="h-2 w-2 rounded-full bg-white shadow" />
          </div>
        </div>
      </div>
    </div>
  )
}
