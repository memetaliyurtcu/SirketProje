"use client"

import { useEffect, useRef, useMemo } from "react"
import { gsap } from "gsap"

interface SplitTextProps {
  text: string
  className?: string
  delay?: number
  duration?: number
  ease?: string
  splitType?: "chars" | "words" | "lines"
  from?: gsap.TweenVars
  to?: gsap.TweenVars
  threshold?: number
  rootMargin?: string
  textAlign?: "left" | "center" | "right"
  onAnimationComplete?: () => void
}

export default function SplitText({
  text,
  className = "",
  delay = 0,
  duration = 0.6,
  ease = "power3.out",
  splitType = "chars",
  from = { opacity: 0, y: 40 },
  to = { opacity: 1, y: 0 },
  threshold = 0.1,
  rootMargin = "-100px",
  textAlign = "center",
  onAnimationComplete,
}: SplitTextProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const hasAnimated = useRef(false)

  const elements = useMemo(() => {
    if (splitType === "chars") {
      return text.split("").map((char, i) => (
        <span key={i} className="split-char inline-block" style={{ whiteSpace: char === " " ? "pre" : "normal" }}>
          {char === " " ? "\u00A0" : char}
        </span>
      ))
    } else if (splitType === "words") {
      return text.split(" ").map((word, i) => (
        <span key={i} className="split-word inline-block mr-[0.25em]">
          {word}
        </span>
      ))
    } else {
      return text.split("\n").map((line, i) => (
        <span key={i} className="split-line block">
          {line}
        </span>
      ))
    }
  }, [text, splitType])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const splitElements = container.querySelectorAll(
      `.split-${splitType === "chars" ? "char" : splitType === "words" ? "word" : "line"}`,
    )

    gsap.set(splitElements, from)

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasAnimated.current) {
            hasAnimated.current = true
            gsap.to(splitElements, {
              ...to,
              duration,
              ease,
              stagger: 0.03,
              delay,
              onComplete: onAnimationComplete,
            })
            observer.unobserve(container)
          }
        })
      },
      { threshold, rootMargin },
    )

    observer.observe(container)

    return () => observer.disconnect()
  }, [splitType, from, to, duration, ease, delay, threshold, rootMargin, onAnimationComplete])

  return (
    <div ref={containerRef} className={className} style={{ textAlign, overflow: "hidden" }}>
      {elements}
    </div>
  )
}
