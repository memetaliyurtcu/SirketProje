"use client"

import { useState, useEffect } from "react"
import Image, { ImageProps } from "next/image"
import { cn } from "@/lib/utils"

interface SafeImageProps extends Omit<ImageProps, "src"> {
  src?: string | null
  fallbackSrc?: string
}

export function SafeImage({
  src,
  fallbackSrc = "/placeholder.svg",
  alt,
  className,
  ...props
}: SafeImageProps) {
  const [error, setError] = useState(false)
  const [currentSrc, setCurrentSrc] = useState<string>(fallbackSrc)

  useEffect(() => {
    setError(false)
    setCurrentSrc(src || fallbackSrc)
  }, [src, fallbackSrc])

  // Add sizes prop when fill is used
  const sizes = (props as any).fill ? "(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 1200px" : undefined

  return (
    <Image
      {...props}
      src={currentSrc}
      alt={alt || "Image"}
      className={cn(className, error ? "opacity-80" : "")}
      sizes={sizes}
      onError={() => {
        if (!error) {
          setError(true)
          setCurrentSrc(fallbackSrc)
        }
      }}
    />
  )
}
