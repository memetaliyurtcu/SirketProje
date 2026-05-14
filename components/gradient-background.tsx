"use client"

import { useEffect, useRef } from "react"
import { gsap } from "gsap"

interface GradientBackgroundProps {
  className?: string
  colors?: string[]
  animate?: boolean
  speed?: number
  blur?: number
}

export default function GradientBackground({
  className = "",
  colors = ["#166534", "#15803d", "#22c55e", "#0f766e"],
  animate = true,
  speed = 20,
  blur = 100,
}: GradientBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const blobsRef = useRef<HTMLDivElement[]>([])

  useEffect(() => {
    if (!animate || !containerRef.current) return

    blobsRef.current.forEach((blob, i) => {
      if (!blob) return

      gsap.to(blob, {
        x: `random(-100, 100)`,
        y: `random(-100, 100)`,
        scale: `random(0.8, 1.2)`,
        duration: speed + i * 2,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      })
    })

    return () => {
      blobsRef.current.forEach((blob) => {
        if (blob) gsap.killTweensOf(blob)
      })
    }
  }, [animate, speed])

  return (
    <div ref={containerRef} className={`absolute inset-0 overflow-hidden ${className}`}>
      {colors.map((color, i) => (
        <div
          key={i}
          ref={(el) => {
            if (el) blobsRef.current[i] = el
          }}
          className="absolute rounded-full"
          style={{
            background: color,
            width: `${40 + i * 10}%`,
            height: `${40 + i * 10}%`,
            left: `${20 + (i % 2) * 40}%`,
            top: `${20 + Math.floor(i / 2) * 40}%`,
            filter: `blur(${blur}px)`,
            opacity: 0.6,
          }}
        />
      ))}
    </div>
  )
}
