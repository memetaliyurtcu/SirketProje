"use client"

import type React from "react"

import { useState, useRef, type MouseEvent } from "react"
import { cn } from "@/lib/utils"

export interface DockVerticalItem {
  icon: React.ReactNode
  label: string
  href?: string
  onClick?: () => void
  isActive?: boolean
}

export interface DockVerticalProps {
  items: DockVerticalItem[]
  className?: string
  magnification?: number
  distance?: number
}

export function DockVertical({ items, className, magnification = 1.5, distance = 100 }: DockVerticalProps) {
  const [mouseY, setMouseY] = useState<number | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const handleMouseMove = (e: MouseEvent) => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect()
      setMouseY(e.clientY - rect.top)
    }
  }

  const handleMouseLeave = () => {
    setMouseY(null)
  }

  return (
    <div
      ref={containerRef}
      className={cn(
        "flex flex-col items-center gap-1 p-2 rounded-2xl",
        "bg-card/95 backdrop-blur-xl",
        "border border-border/50",
        "shadow-2xl shadow-black/50",
        className
      )}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {items.map((item, index) => {
        let scale = 1

        if (mouseY !== null && containerRef.current) {
          const itemElements = containerRef.current.children
          const itemElement = itemElements[index] as HTMLElement
          if (itemElement) {
            const itemRect = itemElement.getBoundingClientRect()
            const containerRect = containerRef.current.getBoundingClientRect()
            const itemCenterY = itemRect.top - containerRect.top + itemRect.height / 2
            const distanceFromMouse = Math.abs(mouseY - itemCenterY)
            scale = Math.max(1, magnification - (distanceFromMouse / distance) * (magnification - 1))
          }
        }

        const Component = item.href ? "a" : "button"
        const props = item.href
          ? { href: item.href, target: "_blank", rel: "noopener noreferrer" }
          : { onClick: item.onClick }

        return (
          <Component
            key={index}
            {...props}
            className={cn(
              "group relative flex items-center justify-center",
              "w-12 h-12 rounded-xl",
              "transition-all duration-150 ease-out",
              item.isActive
                ? "bg-primary/20 text-primary border border-primary/40"
                : "bg-muted/80 text-muted-foreground border border-border/50 hover:text-foreground hover:bg-muted hover:border-border"
            )}
            style={{
              transform: `scale(${scale})`,
              transformOrigin: "center",
            }}
          >
            {item.icon}
            {/* Tooltip - positioned to the right for vertical dock */}
            <span className={cn(
              "absolute left-16 px-3 py-1.5",
              "text-xs font-medium text-foreground",
              "bg-popover border border-border rounded-lg",
              "opacity-0 group-hover:opacity-100",
              "transition-opacity duration-200",
              "whitespace-nowrap pointer-events-none",
              "shadow-lg"
            )}>
              {item.label}
              {/* Arrow pointing left */}
              <span className="absolute -left-1 top-1/2 -translate-y-1/2 w-2 h-2 bg-popover border-l border-t border-border -rotate-45" />
            </span>
          </Component>
        )
      })}
    </div>
  )
}
