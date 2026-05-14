"use client"

import { motion, AnimatePresence } from "framer-motion"
import { Mail, Leaf, Sprout, Sun, CloudRain, Droplets, Wifi, Radio, Cpu, Activity, Zap, BarChart3, ExternalLink } from "lucide-react"
import type { SiteSettings } from "@/lib/settings"
import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { useTranslations } from "next-intl"
import { ShinyText } from "@/components/react-bits/shiny-text"
import { GradientText } from "@/components/react-bits/gradient-text"
import { doc, onSnapshot } from "firebase/firestore"
import { db } from "@/lib/client"

interface MaintenanceContentProps {
    settings: SiteSettings
    returnTo?: string
}

// Animation variants for staggered children
const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.1,
            delayChildren: 0.3,
        },
    },
}

const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.5, ease: [0.4, 0, 0.2, 1] as const },
    },
}

// Floating particles with fixed positions (no Math.random to avoid hydration errors)
const particlePositions = [
    { left: 10, top: 15, duration: 5, delay: 0.2 },
    { left: 25, top: 45, duration: 6, delay: 0.5 },
    { left: 40, top: 20, duration: 4.5, delay: 0.8 },
    { left: 55, top: 70, duration: 5.5, delay: 1.1 },
    { left: 70, top: 35, duration: 6.5, delay: 0.3 },
    { left: 85, top: 60, duration: 5, delay: 0.7 },
    { left: 15, top: 80, duration: 7, delay: 1.5 },
    { left: 45, top: 10, duration: 4, delay: 0.4 },
    { left: 75, top: 85, duration: 5.5, delay: 1.0 },
    { left: 90, top: 25, duration: 6, delay: 0.6 },
    { left: 30, top: 55, duration: 4.5, delay: 1.3 },
    { left: 60, top: 40, duration: 5, delay: 0.9 },
]

function FloatingParticles() {
    return (
        <>
            {particlePositions.map((pos, i) => (
                <motion.div
                    key={i}
                    className="absolute w-1 h-1 bg-primary/20 rounded-full"
                    style={{
                        left: `${pos.left}%`,
                        top: `${pos.top}%`,
                    }}
                    animate={{
                        y: [-20, 20, -20],
                        x: [-10, 10, -10],
                        opacity: [0.2, 0.5, 0.2],
                        scale: [1, 1.5, 1],
                    }}
                    transition={{
                        duration: pos.duration,
                        repeat: Infinity,
                        delay: pos.delay,
                        ease: "easeInOut",
                    }}
                />
            ))}
        </>
    )
}

// Pulsing status indicator
function StatusIndicator({ statusText }: { statusText: string }) {
    return (
        <div className="flex items-center justify-center gap-3">
            <motion.div
                className="relative w-3 h-3"
            >
                {/* Core dot */}
                <motion.div
                    className="absolute inset-0 bg-orange-500 rounded-full"
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{
                        duration: 3,
                        repeat: Infinity,
                        ease: "easeInOut"
                    }}
                />

                {/* Gentle breathing ring - "Like persons/alive" */}
                <motion.div
                    className="absolute inset-0 bg-orange-400 rounded-full"
                    animate={{
                        scale: [1, 1.8],
                        opacity: [0.3, 0]
                    }}
                    transition={{
                        duration: 3,
                        repeat: Infinity,
                        ease: "easeOut"
                    }}
                />
            </motion.div>
            <span className="text-sm text-muted-foreground">{statusText}</span>
        </div>
    )
}

// Data stream with fixed pattern (no Math.random)
const dataStreamPattern = [
    [1, 0, 1, 0, 1, 1],
    [0, 1, 1, 0, 0, 1],
    [1, 1, 0, 1, 0, 0],
    [0, 0, 1, 1, 1, 0],
    [1, 0, 0, 1, 0, 1],
    [0, 1, 0, 0, 1, 1],
    [1, 1, 1, 0, 0, 0],
    [0, 0, 0, 1, 1, 1],
]

function DataStream() {
    return (
        <div className="absolute right-8 top-20 hidden sm:flex flex-col gap-1 opacity-40">
            {dataStreamPattern.map((row, i) => (
                <motion.div
                    key={i}
                    className="flex gap-0.5"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: [0, 1, 0], x: [-10, 0, 10] }}
                    transition={{
                        duration: 2,
                        repeat: Infinity,
                        delay: i * 0.2,
                    }}
                >
                    {row.map((val, j) => (
                        <div
                            key={j}
                            className={`w-1 h-1 rounded-full ${val ? "bg-primary" : "bg-blue-400"}`}
                        />
                    ))}
                </motion.div>
            ))}
        </div>
    )
}

// Circuit lines background
function CircuitBackground() {
    return (
        <svg className="absolute inset-0 w-full h-full opacity-5" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <pattern id="circuit" x="0" y="0" width="100" height="100" patternUnits="userSpaceOnUse">
                    <path d="M 0 50 L 30 50 L 40 40 L 60 40 L 70 50 L 100 50" stroke="currentColor" strokeWidth="1" fill="none" />
                    <path d="M 50 0 L 50 30 L 40 40 L 40 60 L 50 70 L 50 100" stroke="currentColor" strokeWidth="1" fill="none" />
                    <circle cx="40" cy="40" r="3" fill="currentColor" />
                    <circle cx="60" cy="60" r="2" fill="currentColor" />
                </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#circuit)" />
        </svg>
    )
}

/** Only allow relative paths to prevent open-redirect attacks. */
function safeReturnPath(raw: string | undefined): string | null {
    if (!raw) return null
    try {
        const decoded = decodeURIComponent(raw)
        // Must start with "/" but not "//" (which browsers treat as protocol-relative)
        if (!decoded.startsWith("/") || decoded.startsWith("//") || decoded.startsWith("/\\")) return null
        // Double-check: parsing against a localhost base must not escape the origin
        const parsed = new URL(decoded, "http://localhost")
        if (parsed.origin !== "http://localhost") return null
        return decoded
    } catch {
        return null
    }
}

export default function MaintenanceContent({ settings, returnTo }: MaintenanceContentProps) {
    const t = useTranslations('Maintenance')
    const pathname = usePathname()
    const [mounted, setMounted] = useState(false)

    // Validate and decode the returnTo path to prevent open redirects
    const originalPath = safeReturnPath(returnTo)

    useEffect(() => {
        setMounted(true)

        // Real-time listener for maintenance status (WebSocket-like usage)
        const unsubscribe = onSnapshot(doc(db, "siteSettings", "general"), (doc) => {
            if (doc.exists()) {
                const data = doc.data()
                if (data?.features?.maintenanceMode === false) {
                    // Maintenance is over! Redirect to original page or reload
                    if (originalPath) {
                        window.location.href = originalPath
                    } else {
                        window.location.reload()
                    }
                }
            }
        }, (error) => {
            console.error("Failed to listen to maintenance status", error)
        })

        return () => unsubscribe()
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [originalPath])

    return (
        <div className="min-h-screen w-full max-w-full flex items-center justify-center bg-linear-to-br from-green-50 via-background to-blue-50 dark:from-green-950/20 dark:via-background dark:to-blue-950/20 p-4 overflow-hidden relative">
            {/* Circuit Background */}
            <CircuitBackground />

            {/* Floating Particles */}
            <div className="absolute inset-0 pointer-events-none">
                <FloatingParticles />
            </div>

            {/* Data Stream */}
            <DataStream />

            {/* Animated Background Elements */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                {/* Floating Tech Icons */}
                {[
                    { Icon: Leaf, x: "10%", y: "15%", delay: 0 },
                    { Icon: Sprout, x: "85%", y: "20%", delay: 0.5 },
                    { Icon: Cpu, x: "20%", y: "75%", delay: 1 },
                    { Icon: Activity, x: "80%", y: "70%", delay: 1.5 },
                    { Icon: Radio, x: "15%", y: "45%", delay: 2 },
                    { Icon: BarChart3, x: "88%", y: "50%", delay: 2.5 },
                ].map(({ Icon, x, y, delay }, i) => (
                    <motion.div
                        key={i}
                        className="absolute"
                        style={{ left: x, top: y }}
                        animate={{
                            y: [0, -20, 0],
                            rotate: [0, 5, -5, 0],
                            scale: [1, 1.1, 1],
                        }}
                        transition={{
                            duration: 4 + i,
                            repeat: Infinity,
                            ease: "easeInOut",
                            delay,
                        }}
                    >
                        <Icon className="w-5 h-5 text-primary/20" />
                    </motion.div>
                ))}

                {/* Animated Sun with rays */}
                <motion.div
                    className="absolute top-12 right-[12%]"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
                >
                    <motion.div
                        animate={{ scale: [1, 1.1, 1] }}
                        transition={{ duration: 3, repeat: Infinity }}
                    >
                        <Sun className="w-14 h-14 text-yellow-400/25" />
                    </motion.div>
                    {/* Sun rays */}
                    {[...Array(8)].map((_, i) => (
                        <motion.div
                            key={i}
                            className="absolute top-1/2 left-1/2 w-8 h-0.5 bg-yellow-400/10 origin-left"
                            style={{ rotate: i * 45 }}
                            animate={{ scaleX: [1, 1.5, 1], opacity: [0.1, 0.3, 0.1] }}
                            transition={{ duration: 2, repeat: Infinity, delay: i * 0.2 }}
                        />
                    ))}
                </motion.div>

                {/* Rain cloud with enhanced droplets */}
                <motion.div
                    className="absolute top-20 left-[8%]"
                    animate={{ y: [0, -10, 0], x: [0, 5, 0] }}
                    transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                >
                    <CloudRain className="w-10 h-10 text-blue-300/25" />
                    {[...Array(5)].map((_, i) => (
                        <motion.div
                            key={i}
                            className="absolute"
                            style={{ left: `${5 + i * 8}px`, top: "40px" }}
                            animate={{ y: [0, 35], opacity: [0.8, 0], scale: [1, 0.5] }}
                            transition={{
                                duration: 0.8,
                                repeat: Infinity,
                                delay: i * 0.15,
                                ease: "easeIn",
                            }}
                        >
                            <Droplets className="w-1.5 h-1.5 text-blue-400/50" />
                        </motion.div>
                    ))}
                </motion.div>
            </div>

            {/* Main Content */}
            <motion.div
                className="max-w-lg w-full text-center space-y-8 relative z-10"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
            >
                {/* Site Branding - Clean text style like public page */}
                <motion.div className="text-center" variants={itemVariants}>
                    <div className="flex items-center justify-center gap-3 mb-3">
                        <Leaf className="w-8 h-8 text-primary" />
                        <h2 className="text-3xl md:text-4xl font-bold text-foreground">
                            {settings.siteName}
                        </h2>
                    </div>
                    <p className="text-lg text-muted-foreground">
                        {settings.siteTagline || settings.siteDescription}
                    </p>
                </motion.div>

                {/* Globe Visualization */}
                <motion.div
                    className="relative w-64 h-56 mx-auto"
                    variants={itemVariants}
                >
                    {/* Glowing background effect */}
                    <motion.div
                        className="absolute inset-0 bg-linear-to-r from-primary/10 via-blue-500/10 to-primary/10 rounded-full blur-3xl"
                        animate={{ opacity: [0.3, 0.6, 0.3], scale: [0.9, 1.1, 0.9] }}
                        transition={{ duration: 4, repeat: Infinity }}
                    />

                    {/* Earth/Globe */}
                    <motion.div
                        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28"
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: 0.5, type: "spring" }}
                    >
                        {/* Globe base with gradient */}
                        <div className="relative w-full h-full rounded-full bg-linear-to-br from-blue-400 via-green-400 to-blue-500 dark:from-blue-500 dark:via-green-500 dark:to-blue-600 shadow-xl overflow-hidden">
                            {/* Continents/Land pattern */}
                            <div className="absolute top-4 left-3 w-6 h-4 bg-green-500/60 rounded-full rotate-12" />
                            <div className="absolute top-8 right-4 w-8 h-5 bg-green-500/60 rounded-full -rotate-12" />
                            <div className="absolute bottom-6 left-5 w-5 h-6 bg-green-500/60 rounded-full" />
                            <div className="absolute bottom-8 right-6 w-4 h-3 bg-green-500/60 rounded-full rotate-45" />

                            {/* Globe shine */}
                            <div className="absolute top-2 left-4 w-4 h-8 bg-white/20 rounded-full rotate-45 blur-sm" />

                            {/* Rotating overlay for movement effect */}
                            <motion.div
                                className="absolute inset-0 bg-linear-to-r from-transparent via-white/5 to-transparent"
                                animate={{ x: ["-100%", "200%"] }}
                                transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                            />
                        </div>

                        {/* Orbit ring */}
                        <motion.div
                            className="absolute -inset-5 border-2 border-dashed border-primary/20 rounded-full"
                            animate={{ rotate: 360 }}
                            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                        />
                    </motion.div>



                    {/* Data Points on Earth */}
                    {[
                        { x: 5, y: -8 },
                        { x: -12, y: 8 },
                        { x: 15, y: 5 },
                    ].map((point, i) => (
                        <motion.div
                            key={i}
                            className="absolute left-1/2 top-1/2"
                            style={{ x: point.x, y: point.y }}
                        >
                            <motion.div
                                className="w-2 h-2 bg-yellow-400 rounded-full"
                                initial={{ scale: 0 }}
                                animate={{ scale: [0, 1, 0] }}
                                transition={{ duration: 2, repeat: Infinity, delay: i * 0.7 }}
                            />
                            <motion.div
                                className="absolute inset-0 bg-yellow-300 rounded-full"
                                animate={{ scale: [1, 2.5], opacity: [0.6, 0] }}
                                transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.7 }}
                            />
                        </motion.div>
                    ))}

                    {/* Floating Data Icons around globe */}
                    {[
                        { Icon: Activity, x: -75, y: -30, delay: 0 },
                        { Icon: BarChart3, x: 75, y: -35, delay: 0.5 },
                        { Icon: Cpu, x: -70, y: 40, delay: 1 },
                        { Icon: Radio, x: 70, y: 45, delay: 1.5 },
                    ].map(({ Icon, x, y, delay }, i) => (
                        <motion.div
                            key={i}
                            className="absolute left-1/2 top-1/2"
                            style={{ x, y }}
                            initial={{ opacity: 0, scale: 0 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 2 + delay }}
                        >
                            <motion.div
                                animate={{ y: [-3, 3, -3] }}
                                transition={{ duration: 2 + i * 0.5, repeat: Infinity }}
                            >
                                <Icon className="w-4 h-4 text-primary/50" />
                            </motion.div>
                            {/* Connection line to globe */}
                            <motion.div
                                className="absolute top-1/2 bg-primary/20 h-px origin-right"
                                style={{
                                    width: Math.abs(x) - 20,
                                    right: x > 0 ? "100%" : "auto",
                                    left: x < 0 ? "100%" : "auto",
                                }}
                                animate={{ opacity: [0.2, 0.5, 0.2] }}
                                transition={{ duration: 2, repeat: Infinity, delay: i * 0.3 }}
                            />
                        </motion.div>
                    ))}

                    {/* WiFi/Connection indicator */}
                    <motion.div
                        className="absolute top-2 right-4"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 3 }}
                    >
                        <Wifi className="w-5 h-5 text-primary/40" />
                        <motion.div
                            className="absolute inset-0"
                            animate={{ opacity: [0.2, 0.8, 0.2] }}
                            transition={{ duration: 1.5, repeat: Infinity }}
                        >
                            <Wifi className="w-5 h-5 text-primary" />
                        </motion.div>
                    </motion.div>
                </motion.div>

                {/* Title with React Bits components */}
                <motion.div className="space-y-4" variants={itemVariants}>
                    <h1 className="text-4xl font-bold">
                        <GradientText
                            colors={['#22c55e', '#3b82f6', '#22c55e']}
                            animationSpeed={6}
                            className="text-4xl"
                        >
                            {t('title')}
                        </GradientText>
                    </h1>
                    <p className="text-muted-foreground text-lg">
                        <ShinyText
                            text={t('subtitle')}
                            speed={4}
                            className="text-muted-foreground"
                        />
                    </p>
                </motion.div>

                {/* Status Indicator */}
                <motion.div className="flex flex-col items-center gap-2" variants={itemVariants}>
                    <StatusIndicator statusText={t('statusText')} />
                    <p className="text-xs text-muted-foreground">
                        {settings.features.maintenanceMessage || t('defaultMessage')}
                    </p>
                </motion.div>



                {/* Enhanced Loading Dots */}
                <motion.div className="flex items-center justify-center gap-2" variants={itemVariants}>
                    {[0, 1, 2, 3, 4].map((i) => (
                        <motion.div
                            key={i}
                            className="w-2 h-2 bg-primary rounded-full"
                            animate={{
                                y: [0, -12, 0],
                                scale: [1, 1.3, 1],
                                opacity: [0.5, 1, 0.5],
                            }}
                            transition={{
                                duration: 0.8,
                                repeat: Infinity,
                                delay: i * 0.1,
                                ease: "easeInOut",
                            }}
                        />
                    ))}
                </motion.div>

                {/* Social Media Links */}
                {settings.socialLinks && Object.values(settings.socialLinks).some(link => link) && (
                    <motion.div
                        className="flex flex-col items-center gap-3"
                        variants={itemVariants}
                    >
                        <p className="text-sm text-muted-foreground">{t('keepInTouch')}</p>
                        <div className="flex items-center justify-center gap-4">
                            {settings.socialLinks.twitter && (
                                <motion.a
                                    href={settings.socialLinks.twitter}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-10 h-10 flex items-center justify-center rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                                    whileHover={{ scale: 1.15, y: -3 }}
                                    whileTap={{ scale: 0.9 }}
                                    title="Twitter"
                                >
                                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                                    </svg>
                                </motion.a>
                            )}
                            {settings.socialLinks.linkedin && (
                                <motion.a
                                    href={settings.socialLinks.linkedin}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-10 h-10 flex items-center justify-center rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                                    whileHover={{ scale: 1.15, y: -3 }}
                                    whileTap={{ scale: 0.9 }}
                                    title="LinkedIn"
                                >
                                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                                        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                                    </svg>
                                </motion.a>
                            )}
                            {settings.socialLinks.facebook && (
                                <motion.a
                                    href={settings.socialLinks.facebook}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-10 h-10 flex items-center justify-center rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                                    whileHover={{ scale: 1.15, y: -3 }}
                                    whileTap={{ scale: 0.9 }}
                                    title="Facebook"
                                >
                                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                                        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                                    </svg>
                                </motion.a>
                            )}
                            {settings.socialLinks.instagram && (
                                <motion.a
                                    href={settings.socialLinks.instagram}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-10 h-10 flex items-center justify-center rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                                    whileHover={{ scale: 1.15, y: -3 }}
                                    whileTap={{ scale: 0.9 }}
                                    title="Instagram"
                                >
                                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                                        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                                    </svg>
                                </motion.a>
                            )}
                            {settings.socialLinks.youtube && (
                                <motion.a
                                    href={settings.socialLinks.youtube}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-10 h-10 flex items-center justify-center rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                                    whileHover={{ scale: 1.15, y: -3 }}
                                    whileTap={{ scale: 0.9 }}
                                    title="YouTube"
                                >
                                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                                        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                                    </svg>
                                </motion.a>
                            )}
                            {settings.socialLinks.github && (
                                <motion.a
                                    href={settings.socialLinks.github}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-10 h-10 flex items-center justify-center rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                                    whileHover={{ scale: 1.15, y: -3 }}
                                    whileTap={{ scale: 0.9 }}
                                    title="GitHub"
                                >
                                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                                        <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                                    </svg>
                                </motion.a>
                            )}
                        </div>
                    </motion.div>
                )}

                {/* Contact Link */}
                {settings.contactEmail && (
                    <motion.div variants={itemVariants}>
                        <motion.a
                            href={`mailto:${settings.contactEmail}`}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors text-sm font-medium"
                            whileHover={{ scale: 1.05, y: -2 }}
                            whileTap={{ scale: 0.95 }}
                        >
                            <Mail className="w-4 h-4" />
                            {t('contactUrgent')}
                        </motion.a>
                    </motion.div>
                )}

                {/* Requested Page Indicator */}
                {originalPath && !originalPath.includes("/maintenance") && (
                    <motion.div variants={itemVariants} className="pt-8 opacity-60">
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-background/50 border border-border/50 text-xs text-muted-foreground backdrop-blur-sm">
                            <ExternalLink className="w-3 h-3" />
                            <span>{t('accessingPath')} <code className="font-mono bg-muted/50 px-1 py-0.5 rounded">{originalPath}</code></span>
                        </div>
                    </motion.div>
                )}
            </motion.div>
        </div>
    )
}
