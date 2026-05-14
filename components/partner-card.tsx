import Link from "next/link"
import { ExternalLink, MapPin } from "lucide-react"
import { useTranslations } from "next-intl"

import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import AnimatedCard from "@/components/animated-card"
import { ThemeAwareLogo } from "@/components/theme-aware-logo"
import type { Partner } from "@/lib/types"
import { cn } from "@/lib/utils"

interface PartnerCardProps {
    partner: Partner
    variant?: "simple" | "detailed"
    className?: string
}

const tagColors: Record<string, string> = {
    university: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    company: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    consulting: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
    research: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
    coordinator: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
}

export function PartnerCard({ partner, variant = "simple", className }: PartnerCardProps) {
    const t = useTranslations('PartnerCard')

    if (variant === "detailed") {
        return (
            <AnimatedCard className={cn("h-full", className)}>
                <Card className="group h-full border-border/50 hover:border-primary/50 transition-all duration-300 overflow-hidden relative bg-gradient-to-br from-background to-muted/30">
                    {/* Coordinator Badge */}
                    {partner.tags?.includes("coordinator") && (
                        <div className="absolute top-0 right-0 bg-gradient-to-l from-primary to-primary/80 text-primary-foreground px-4 py-1 text-xs font-semibold rounded-bl-lg z-10">
                            {t('coordinator')}
                        </div>
                    )}

                    {/* Header with Logo */}
                    <div className="relative h-104 bg-gradient-to-br from-muted/50 to-muted flex items-center justify-center overflow-hidden">
                        <div className="relative w-96 h-96 group-hover:scale-110 transition-transform duration-300">
                            <ThemeAwareLogo
                                logoPathLight={partner.logoPathLight}
                                logoPathDark={partner.logoPathDark}
                                logoPath={partner.logoPath}
                                alt={partner.name}
                                fill
                                className="object-contain drop-shadow-md"
                            />
                        </div>
                        {/* Decorative gradient overlay */}
                        <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent pointer-events-none" />
                    </div>

                    {/* Content */}
                    <CardContent className="p-6 relative">
                        <div className="mb-4">
                            <h3 className="font-bold text-lg text-foreground group-hover:text-primary transition-colors line-clamp-2 mb-1">
                                {partner.name}
                            </h3>
                            {partner.country && (
                                <div className="flex items-center gap-1.5 text-muted-foreground text-sm">
                                    <MapPin className="w-3.5 h-3.5 text-primary" />
                                    {partner.country}
                                </div>
                            )}
                        </div>

                        <p className="text-muted-foreground text-sm mb-4 line-clamp-3 leading-relaxed">
                            {partner.description}
                        </p>

                        {/* Tags */}
                        {partner.tags && partner.tags.length > 0 && (
                            <div className="flex flex-wrap gap-2 mb-5">
                                {partner.tags.filter(t => t !== "coordinator").map((tag) => (
                                    <Badge key={tag} variant="secondary" className={`${tagColors[tag] || ""} text-xs font-medium`}>
                                        {tag.charAt(0).toUpperCase() + tag.slice(1)}
                                    </Badge>
                                ))}
                            </div>
                        )}

                        {/* Action Row */}
                        <div className="flex items-center justify-between pt-4 border-t border-border/50">
                            {partner.website && partner.website !== "#" ? (
                                <Link
                                    href={partner.website}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-2 text-primary hover:text-primary/80 text-sm font-medium group/link"
                                >
                                    <span>{t('visitWebsite')}</span>
                                    <ExternalLink className="w-3.5 h-3.5 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 transition-transform" />
                                </Link>
                            ) : (
                                    <span className="text-muted-foreground/50 text-sm">{t('noWebsite')}</span>
                            )}

                            {/* Country Flag Emoji (visual touch) */}
                            <span className="text-2xl opacity-50 group-hover:opacity-100 transition-opacity">
                                {partner.country === "Germany" ? "🇩🇪" :
                                    partner.country === "Turkey" || partner.country === "Türkiye" ? "🇹🇷" :
                                        partner.country === "Italy" ? "🇮🇹" :
                                            partner.country === "Austria" ? "🇦🇹" : ""}
                            </span>
                        </div>
                    </CardContent>
                </Card>
            </AnimatedCard>
        )
    }

    // Simple Variant (Default)
    return (
        <AnimatedCard className={cn("h-full", className)}>
            <Card className="h-full border-border/50 hover:shadow-lg transition-all">
                <CardContent className="p-6">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="w-16 h-16 relative rounded-lg overflow-hidden bg-muted flex items-center justify-center shrink-0">
                            <ThemeAwareLogo
                                logoPathLight={partner.logoPathLight}
                                logoPathDark={partner.logoPathDark}
                                logoPath={partner.logoPath}
                                alt={partner.name}
                                fill
                                className="object-contain p-2"
                            />
                        </div>
                        <div>
                            <h3 className="font-semibold text-foreground line-clamp-2">{partner.name}</h3>
                            {partner.tags && partner.tags.length > 0 && (
                                <p className="text-primary text-sm">{partner.tags[0].charAt(0).toUpperCase() + partner.tags[0].slice(1)}</p>
                            )}
                            {partner.country && (
                                <p className="text-muted-foreground text-xs">{partner.country}</p>
                            )}
                        </div>
                    </div>
                    <p className="text-muted-foreground text-sm line-clamp-3">{partner.description}</p>
                    {partner.website && (
                        <Link
                            href={partner.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary text-sm hover:underline mt-3 inline-block"
                        >
                            {t('visitWebsite')} →
                        </Link>
                    )}
                </CardContent>
            </Card>
        </AnimatedCard>
    )
}
