"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { gsap } from "gsap"

interface FadeContentProps {
  children: ReactNode
  className?: string
  delay?: number
  duration?: number
  direction?: "up" | "down" | "left" | "right" | "none"
  distance?: number
  threshold?: number
  blur?: boolean
  scale?: number
  stagger?: number
}

export default function FadeContent({
  children,
  className = "",
  delay = 0,
  duration = 0.8,
  direction = "up",
  distance = 30,
  threshold = 0.1,
  blur = false,
  scale = 1,
  stagger = 0,
}: FadeContentProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const hasAnimated = useRef(false)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const elements = stagger > 0 ? container.children : [container]

    const initialProps: gsap.TweenVars = {
      opacity: 0,
      scale: scale !== 1 ? scale : undefined,
      filter: blur ? "blur(10px)" : undefined,
    }

    switch (direction) {
      case "up":
        initialProps.y = distance
        break
      case "down":
        initialProps.y = -distance
        break
      case "left":
        initialProps.x = distance
        break
      case "right":
        initialProps.x = -distance
        break
    }

    gsap.set(elements, initialProps)

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasAnimated.current) {
            hasAnimated.current = true

            gsap.to(elements, {
              opacity: 1,
              x: 0,
              y: 0,
              scale: 1,
              filter: "blur(0px)",
              duration,
              ease: "power3.out",
              delay,
              stagger: stagger > 0 ? stagger : 0,
            })

            observer.unobserve(container)
          }
        })
      },
      { threshold },
    )

    observer.observe(container)

    return () => observer.disconnect()
  }, [delay, duration, direction, distance, threshold, blur, scale, stagger])

  return (
    <div ref={containerRef} className={className}>
      {children}
    </div>
  )
}
