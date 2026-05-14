import type { Metadata } from "next"
import Link from "next/link"
import { ExternalLink, MapPin, Sparkles } from "lucide-react"
import ScrollReveal from "@/components/scroll-reveal"
import { ThemeAwareLogo } from "@/components/theme-aware-logo"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { PageHeader } from "@/components/page-header"
import { SectionHeader } from "@/components/sections/section-header"
import { CtaSection } from "@/components/sections/cta-section"
import { getPartners } from "@/lib/data"
import { ContentViewTracker } from "@/components/content-view-tracker"
import { getTranslations, setRequestLocale } from "next-intl/server"
import type { Partner } from "@/lib/types"

export const revalidate = 3600

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "Partners" })
  return {
    title: t("heroTitle"),
    description: t("heroSubtitle"),
  }
}

function countryFlag(country?: string): string {
  if (!country) return ""
  const c = country.toLowerCase()
  if (c.includes("german") || c === "de") return "🇩🇪"
  if (c.includes("turk") || c === "tr" || c.includes("türk")) return "🇹🇷"
  if (c.includes("ital") || c === "it") return "🇮🇹"
  if (c.includes("austr") || c === "at") return "🇦🇹"
  return ""
}

// Per-partner contribution chips — keys map to Partners.contributions.* in messages/*.json.
// Keyed by partner name so it works regardless of Firestore document id.
// Add an entry per partner once partner names are finalised.
const CONTRIBUTIONS_BY_NAME: Record<string, string[]> = {}

function PartnerDetailBlock({
  partner,
  roleLabel,
  contributions,
  contributionsLabel,
  i,
}: {
  partner: Partner
  roleLabel: string
  contributions: string[]
  contributionsLabel: string
  i: number
}) {
  const isCoordinator = partner.tags?.includes("coordinator")
  return (
    <ScrollReveal delay={i * 0.08}>
      <Card className="overflow-hidden border-border/50">
        <div className="grid md:grid-cols-[260px_1fr]">
          {/* Logo */}
          <div className="relative bg-gradient-to-br from-muted/60 to-muted flex items-center justify-center p-8 min-h-[220px]">
            <div className="relative w-48 h-32">
              <ThemeAwareLogo
                logoPathLight={partner.logoPathLight}
                logoPathDark={partner.logoPathDark}
                logoPath={partner.logoPath}
                alt={partner.name}
                fill
                className="object-contain drop-shadow-sm"
              />
            </div>
          </div>

          {/* Content */}
          <CardContent className="p-6 md:p-8">
            <div className="flex items-start flex-wrap gap-3 mb-3">
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-xl md:text-2xl text-foreground flex items-center gap-2 flex-wrap">
                  <span>{partner.name}</span>
                  {partner.country && (
                    <span className="text-base font-normal text-muted-foreground">
                      ({partner.country})
                    </span>
                  )}
                  <span className="text-2xl" aria-hidden="true">{countryFlag(partner.country)}</span>
                </h3>
                <Badge
                  variant={isCoordinator ? "default" : "secondary"}
                  className="mt-2"
                >
                  {roleLabel}
                </Badge>
              </div>
              {partner.country && (
                <div className="flex items-center gap-1.5 text-muted-foreground text-sm shrink-0">
                  <MapPin className="w-4 h-4 text-primary" />
                  {partner.country}
                </div>
              )}
            </div>

            <p className="text-muted-foreground leading-relaxed whitespace-pre-line mt-4">
              {partner.description}
            </p>

            {contributions.length > 0 && (
              <div className="mt-5">
                <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">
                  <Sparkles className="w-3 h-3 text-primary" aria-hidden />
                  {contributionsLabel}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {contributions.map((label) => (
                    <Badge
                      key={label}
                      variant="secondary"
                      className="bg-primary/5 hover:bg-primary/10 text-foreground border border-primary/15 font-medium transition-colors"
                    >
                      {label}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {partner.website && partner.website !== "#" && (
              <Link
                href={partner.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 mt-5 text-primary hover:text-primary/80 text-sm font-medium group"
              >
                <span>{partner.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}</span>
                <ExternalLink className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </Link>
            )}
          </CardContent>
        </div>
      </Card>
    </ScrollReveal>
  )
}

export default async function PartnersPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)

  const t = await getTranslations("Partners")
  const partners = await getPartners(locale)

  const contributionLabel = (key: string): string => {
    const v = t(`contributions.${key}` as any)
    // Fall back to the raw key if translation missing, instead of rendering nothing
    return v && v !== `contributions.${key}` ? v : key
  }

  return (
    <>
      <ContentViewTracker contentId="partners" contentType="static_page" />

      <PageHeader title={t("heroTitle")} description={t("heroSubtitle")} />

      {/* 1. Introduction */}
      <section className="py-12">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl">
          <ScrollReveal>
            <p className="text-lg text-muted-foreground leading-relaxed whitespace-pre-line">
              {t("intro")}
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* 2. Partner detail blocks */}
      <section className="py-12 bg-muted/20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            label={t("consortiumLabel")}
            title={t("consortiumTitle")}
            description={t("consortiumDesc")}
          />

          {partners.length > 0 ? (
            <div className="space-y-6 max-w-5xl mx-auto">
              {partners.map((partner, i) => {
                const isCoordinator = partner.tags?.includes("coordinator")
                const contribKeys = CONTRIBUTIONS_BY_NAME[partner.name] ?? []
                return (
                  <PartnerDetailBlock
                    key={partner.id}
                    partner={partner}
                    roleLabel={isCoordinator ? t("roleCoordinator") : t("rolePartner")}
                    contributions={contribKeys.map(contributionLabel)}
                    contributionsLabel={t("rolesResponsibilities.title")}
                    i={i}
                  />
                )
              })}
            </div>
          ) : (
            <p className="text-center text-muted-foreground">{t("noPartners")}</p>
          )}
        </div>
      </section>

      {/* 6. Logo strip */}
      {partners.length > 0 && (
        <section className="py-12 bg-muted/30">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <ScrollReveal>
              <div className="flex flex-wrap justify-center items-center gap-8 md:gap-12">
                {partners.map((partner) => (
                  <div
                    key={partner.id}
                    className="w-28 h-16 relative grayscale hover:grayscale-0 opacity-60 hover:opacity-100 transition-all"
                  >
                    <ThemeAwareLogo
                      logoPathLight={partner.logoPathLight}
                      logoPathDark={partner.logoPathDark}
                      logoPath={partner.logoPath}
                      alt={partner.name}
                      fill
                      className="object-contain"
                    />
                  </div>
                ))}
              </div>
            </ScrollReveal>
          </div>
        </section>
      )}

      {/* CTA */}
      <CtaSection
        title={t("ctaTitle")}
        description={t("ctaDesc")}
        withBackground={false}
        actions={[{ label: t("contactUs"), href: "/contact" }]}
      />
    </>
  )
}
