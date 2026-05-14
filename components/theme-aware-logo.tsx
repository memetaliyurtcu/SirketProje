"use client"

import { useState, useEffect } from "react"
import { SafeImage } from "@/components/safe-image"
import { useTheme } from "next-themes"

interface ThemeAwareLogoProps {
    logoPathLight?: string
    logoPathDark?: string
    logoPath?: string  // Legacy fallback
    alt: string
    width?: number
    height?: number
    fill?: boolean
    className?: string
}

/**
 * Renders partner logos based on current theme.
 * Uses logoPathLight for light mode, logoPathDark for dark mode.
 * Falls back to legacy logoPath if theme-specific logos aren't available.
 */
export function ThemeAwareLogo({
    logoPathLight,
    logoPathDark,
    logoPath,
    alt,
    width,
    height,
    fill = false,
    className = "",
}: ThemeAwareLogoProps) {
    const { resolvedTheme } = useTheme()
    const [mounted, setMounted] = useState(false)

    // Avoid hydration mismatch by only showing after mount
    useEffect(() => {
        setMounted(true)
    }, [])

    // Normalize path: handle Firebase Storage URLs and legacy paths
    const normalizePath = (path: string | undefined): string | undefined => {
        if (!path) return undefined

        // Already a valid absolute URL (Firebase Storage URLs)
        if (path.startsWith("http://") || path.startsWith("https://")) {
            return path
        }

        // Legacy paths that stored storage paths instead of URLs
        // These can't be displayed directly - need re-upload
        if (path.startsWith("public/") || path.startsWith("/public/") || path.includes("partners/")) {
            console.warn(`Legacy storage path detected: ${path}. Please re-upload the partner logo.`)
            return undefined
        }

        // Local paths - ensure they start with /
        if (!path.startsWith("/")) {
            return `/${path}`
        }

        return path
    }

    // Get the appropriate logo based on theme
    const getLogo = (isDark: boolean) => {
        const lightLogo = normalizePath(logoPathLight)
        const darkLogo = normalizePath(logoPathDark)
        const legacyLogo = normalizePath(logoPath)

        if (isDark) {
            // Dark mode: prefer dark logo, fallback to light, then legacy
            return darkLogo || lightLogo || legacyLogo || "/placeholder.svg"
        } else {
            // Light mode: prefer light logo, fallback to dark, then legacy
            return lightLogo || darkLogo || legacyLogo || "/placeholder.svg"
        }
    }

    // Use light mode logo for SSR and until mounted to avoid hydration mismatch
    const isDark = mounted && resolvedTheme === "dark"
    const src = getLogo(isDark)

    if (fill) {
        return (
            <SafeImage
                src={src}
                alt={alt}
                fill
                className={className}
            />
        )
    }

    return (
        <SafeImage
            src={src}
            alt={alt}
            width={width || 120}
            height={height || 60}
            className={className}
        />
    )
}
