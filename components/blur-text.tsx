"use client"

import { useEffect, useRef } from "react"
import { gsap } from "gsap"

interface BlurTextProps {
  text: string
  className?: string
  delay?: number
  duration?: number
  yOffset?: number
  animateOnScroll?: boolean
}

export default function BlurText({
  text,
  className = "",
  delay = 0,
  duration = 1,
  yOffset = 20,
  animateOnScroll = true,
}: BlurTextProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const hasAnimated = useRef(false)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const words = container.querySelectorAll(".blur-word")

    gsap.set(words, {
      opacity: 0,
      y: yOffset,
      filter: "blur(10px)",
    })

    const animate = () => {
      if (hasAnimated.current) return
      hasAnimated.current = true

      gsap.to(words, {
        opacity: 1,
        y: 0,
        filter: "blur(0px)",
        duration,
        ease: "power3.out",
        stagger: 0.1,
        delay,
      })
    }

    if (animateOnScroll) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              animate()
              observer.unobserve(container)
            }
          })
        },
        { threshold: 0.1, rootMargin: "-50px" },
      )

      observer.observe(container)
      return () => observer.disconnect()
    } else {
      animate()
    }
  }, [delay, duration, yOffset, animateOnScroll])

  return (
    <div ref={containerRef} className={className}>
      {text.split(" ").map((word, i) => (
        <span key={i} className="blur-word inline-block mr-[0.3em]">
          {word}
        </span>
      ))}
    </div>
  )
}
