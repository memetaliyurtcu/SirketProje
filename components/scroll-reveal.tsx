"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger)
}

interface ScrollRevealProps {
  children: ReactNode
  className?: string
  direction?: "up" | "down" | "left" | "right"
  distance?: number
  duration?: number
  delay?: number
  once?: boolean
}

export default function ScrollReveal({
  children,
  className = "",
  direction = "up",
  distance = 50,
  duration = 0.8,
  delay = 0,
  once = true,
}: ScrollRevealProps) {
  const elementRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = elementRef.current
    if (!element) return

    const initialProps: gsap.TweenVars = { opacity: 0 }
    const animateProps: gsap.TweenVars = { opacity: 1, duration, delay, ease: "power3.out" }

    switch (direction) {
      case "up":
        initialProps.y = distance
        animateProps.y = 0
        break
      case "down":
        initialProps.y = -distance
        animateProps.y = 0
        break
      case "left":
        initialProps.x = distance
        animateProps.x = 0
        break
      case "right":
        initialProps.x = -distance
        animateProps.x = 0
        break
    }

    gsap.set(element, initialProps)

    ScrollTrigger.create({
      trigger: element,
      start: "top 80%",
      once,
      onEnter: () => {
        gsap.to(element, animateProps)
      },
    })

    return () => {
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill())
    }
  }, [direction, distance, duration, delay, once])

  return (
    <div ref={elementRef} className={className}>
      {children}
    </div>
  )
}
