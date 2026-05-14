import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import ScrollReveal from "@/components/scroll-reveal"
import { ThemeAwareLogo } from "@/components/theme-aware-logo"
import { PartnerCard } from "@/components/partner-card"
import { getPartners } from "@/lib/data"
import { ContentViewTracker } from "@/components/content-view-tracker"
import { PageHeader } from "@/components/page-header"
import { getTranslations } from "next-intl/server"
import { SectionHeader } from "@/components/sections/section-header"
import { CtaSection } from "@/components/sections/cta-section"



export async function generateMetadata({
  params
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

export default async function PartnersPage() {
  const t = await getTranslations("Partners")
  const partners = await getPartners()

  return (
    <>
      <ContentViewTracker contentId="partners" contentType="static_page" />
      {/* Hero Section */}
      <PageHeader
        title={t("heroTitle")}
        description={t("heroSubtitle")}
        backLinkHref="/our-project"
        backLinkText={t("backLink")}
      />

      {/* Partners Grid */}
      <section className="py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            label={t("consortiumLabel")}
            title={t("consortiumTitle")}
            description={t("consortiumDesc")}
          />

          {partners.length > 0 ? (
            <div className="grid md:grid-cols-1 lg:grid-cols-1 gap-8">
              {partners.map((partner, index) => (
                <ScrollReveal key={partner.id} delay={index * 0.1}>
                  <PartnerCard partner={partner} variant="detailed" />
                </ScrollReveal>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
                {t("noPartners")}
            </div>
          )}
        </div>
      </section>

      {/* Partner Logos Strip */}
      {
        partners.length > 0 && (
          <section className="py-16 bg-muted/30">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
              <ScrollReveal>
                <div className="flex flex-wrap justify-center items-center gap-8 md:gap-12">
                  {partners.map((partner) => (
                    <div
                      key={partner.id}
                      className="w-24 h-16 relative grayscale hover:grayscale-0 opacity-60 hover:opacity-100 transition-all"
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
        )
      }

      {/* CTA Section */}
      <CtaSection
        title={t("ctaTitle")}
        description={t("ctaDesc")}
        withBackground={false}
        actions={[{ label: t("contactUs"), href: "/contact" }]}
      />
    </>
  )
}
