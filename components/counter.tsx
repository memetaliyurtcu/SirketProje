"use client"

import { useEffect, useRef, useState } from "react"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger)
}

interface CounterProps {
  value: number
  className?: string
  duration?: number
  suffix?: string
  prefix?: string
  decimals?: number
}

export default function Counter({
  value,
  className = "",
  duration = 2,
  suffix = "",
  prefix = "",
  decimals = 0,
}: CounterProps) {
  const [displayValue, setDisplayValue] = useState(0)
  const elementRef = useRef<HTMLSpanElement>(null)
  const hasAnimated = useRef(false)

  useEffect(() => {
    const element = elementRef.current
    if (!element) return

    const trigger = ScrollTrigger.create({
      trigger: element,
      start: "top 80%",
      onEnter: () => {
        if (hasAnimated.current) return
        hasAnimated.current = true

        gsap.to(
          { val: 0 },
          {
            val: value,
            duration,
            ease: "power2.out",
            onUpdate: function () {
              setDisplayValue(Number(this.targets()[0].val.toFixed(decimals)))
            },
          },
        )
      },
    })

    return () => trigger.kill()
  }, [value, duration, decimals])

  return (
    <span ref={elementRef} className={className}>
      {prefix}
      {displayValue.toLocaleString()}
      {suffix}
    </span>
  )
}
