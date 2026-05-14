"use client"

import { useState, useCallback, useEffect } from "react"
import { createPortal } from "react-dom"
import { SafeImage } from "./safe-image"
import { X, ChevronLeft, ChevronRight, ZoomIn } from "lucide-react"
import FadeContent from "./fade-content"

interface ImageGalleryProps {
  images: { src: string; alt: string }[]
  className?: string
  columns?: number
}

export default function ImageGallery({ images, className = "", columns = 3 }: ImageGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => { setMounted(true) }, [])

  const openLightbox = useCallback((index: number) => {
    setSelectedIndex(index)
    document.body.style.overflow = "hidden"
  }, [])

  const closeLightbox = useCallback(() => {
    setSelectedIndex(null)
    document.body.style.overflow = ""
  }, [])

  const goToPrev = useCallback(() => {
    if (selectedIndex === null) return
    setSelectedIndex((selectedIndex - 1 + images.length) % images.length)
  }, [selectedIndex, images.length])

  const goToNext = useCallback(() => {
    if (selectedIndex === null) return
    setSelectedIndex((selectedIndex + 1) % images.length)
  }, [selectedIndex, images.length])

  useEffect(() => {
    if (selectedIndex === null) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox()
      if (e.key === "ArrowLeft") goToPrev()
      if (e.key === "ArrowRight") goToNext()
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [selectedIndex, closeLightbox, goToPrev, goToNext])

  const lightbox = selectedIndex !== null && mounted
    ? createPortal(
        <div
          className="fixed inset-0 z-[9999] bg-black/95 flex items-center justify-center"
          onClick={closeLightbox}
        >
          {/* Close */}
          <button
            onClick={(e) => { e.stopPropagation(); closeLightbox() }}
            className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
          >
            <X className="w-6 h-6 text-white" />
          </button>

          {/* Prev */}
          {images.length > 1 && (
            <button
              onClick={(e) => { e.stopPropagation(); goToPrev() }}
              className="absolute left-4 z-10 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
            >
              <ChevronLeft className="w-7 h-7 text-white" />
            </button>
          )}

          {/* Next */}
          {images.length > 1 && (
            <button
              onClick={(e) => { e.stopPropagation(); goToNext() }}
              className="absolute right-4 z-10 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
            >
              <ChevronRight className="w-7 h-7 text-white" />
            </button>
          )}

          {/* Image */}
          <div className="max-w-[90vw] max-h-[85vh] p-4" onClick={(e) => e.stopPropagation()}>
            <img
              src={images[selectedIndex].src}
              alt={images[selectedIndex].alt}
              className="max-w-full max-h-[80vh] object-contain rounded-lg shadow-2xl"
            />
          </div>

          {/* Counter + caption */}
          <div className="absolute bottom-6 left-0 right-0 text-center">
            <p className="text-white/90 text-sm font-medium">{images[selectedIndex].alt}</p>
            <p className="text-white/50 text-xs mt-1">{selectedIndex + 1} / {images.length}</p>
          </div>
        </div>,
        document.body
      )
    : null

  return (
    <>
      <div
        className={`grid gap-4 ${className}`}
        style={{
          gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        }}
      >
        {images.map((image, index) => (
          <FadeContent
            key={index}
            delay={index * 0.08}
            className="aspect-[4/3] overflow-hidden rounded-xl cursor-pointer group relative"
          >
            <div onClick={() => openLightbox(index)} className="relative w-full h-full">
              <SafeImage
                src={image.src}
                alt={image.alt}
                fill
                className="object-cover transition-transform duration-500 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors duration-300 flex items-center justify-center">
                <ZoomIn className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300 drop-shadow-lg" />
              </div>
            </div>
          </FadeContent>
        ))}
      </div>

      {lightbox}
    </>
  )
}
