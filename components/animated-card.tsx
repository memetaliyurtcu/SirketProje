"use client"

import type { ReactNode, MouseEvent } from "react"

interface AnimatedCardProps {
  children: ReactNode
  className?: string
  enableGlow?: boolean
  glowColor?: string
}

/**
 * Animated card with subtle hover effects.
 * Uses CSS transitions instead of 3D transforms to avoid text blur issues.
 */
export default function AnimatedCard({
  children,
  className = "",
  enableGlow = false,
  glowColor = "rgba(34, 197, 94, 0.15)",
}: AnimatedCardProps) {
  // Simple hover state managed by CSS for crisp text
  return (
    <div
      className={`
        relative overflow-hidden 
        transition-all duration-300 ease-out
        hover:-translate-y-1 hover:shadow-lg
        ${className}
      `}
      style={{
        // Prevent any sub-pixel issues
        WebkitFontSmoothing: "antialiased",
        MozOsxFontSmoothing: "grayscale",
      }}
    >
      {enableGlow && (
        <div
          className="absolute inset-0 opacity-0 hover:opacity-100 transition-opacity duration-300 pointer-events-none"
          style={{
            background: `radial-gradient(circle at center, ${glowColor} 0%, transparent 70%)`,
          }}
        />
      )}
      {children}
    </div>
  )
}
