"use client"

import type React from "react"

import { useState, useRef, type MouseEvent } from "react"
import { cn } from "@/lib/utils"

export interface DockItem {
  icon: React.ReactNode
  label: string
  href?: string
  onClick?: () => void
  isActive?: boolean
}

export interface DockProps {
  items: DockItem[]
  className?: string
  magnification?: number
  distance?: number
}

export function Dock({ items, className, magnification = 1.5, distance = 100 }: DockProps) {
  const [mouseX, setMouseX] = useState<number | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const handleMouseMove = (e: MouseEvent) => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect()
      setMouseX(e.clientX - rect.left)
    }
  }

  const handleMouseLeave = () => {
    setMouseX(null)
  }

  return (
    <div
      ref={containerRef}
      className={cn(
        "flex items-end gap-1 p-2 rounded-2xl",
        "bg-card/95 backdrop-blur-xl",
        "border border-border/50",
        "shadow-2xl shadow-black/50",
        className,
        className?.includes("flex-col") ? "flex-col items-center" : "flex-row"
      )}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {items.map((item, index) => {
        let scale = 1

        if (mouseX !== null && containerRef.current) {
          const itemElements = containerRef.current.children
          const itemElement = itemElements[index] as HTMLElement
          if (itemElement) {
            const itemRect = itemElement.getBoundingClientRect()
            const containerRect = containerRef.current.getBoundingClientRect()
            const itemCenterX = itemRect.left - containerRect.left + itemRect.width / 2
            const distanceFromMouse = Math.abs(mouseX - itemCenterX)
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
              transformOrigin: "bottom",
            }}
          >
            {item.icon}
            {/* Tooltip */}
            <span className={cn(
              "absolute -top-12 px-3 py-1.5",
              "text-xs font-medium text-foreground",
              "bg-popover border border-border rounded-lg",
              "opacity-0 group-hover:opacity-100",
              "transition-opacity duration-200",
              "whitespace-nowrap pointer-events-none",
              "shadow-lg"
            )}>
              {item.label}
              {/* Arrow */}
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-popover border-r border-b border-border rotate-45" />
            </span>
          </Component>
        )
      })}
    </div>
  )
}
