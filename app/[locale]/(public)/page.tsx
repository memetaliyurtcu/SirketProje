import Link from "next/link"
import Image from "next/image"
import { ArrowRight, Download, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import BlurText from "@/components/blur-text"
import FadeContent from "@/components/fade-content"
import GradientBackground from "@/components/gradient-background"
import ScrollReveal from "@/components/scroll-reveal"
import { ActivityFeaturedCard } from "@/components/activity-featured-card"
import { FeaturedActivitiesSection } from "@/components/activities/featured-activities-section"
import { UpcomingEventsSection } from "@/components/activities/upcoming-events-section"
import { AboutSection } from "@/components/sections/about-section"
import { PartnersLogoRow } from "@/components/sections/partners-logo-row"
import { CtaSection } from "@/components/sections/cta-section"

import { getTranslations, getLocale } from "next-intl/server"

import { getPartners } from "@/lib/data"
import ScrollIndicator from "@/components/scroll-indicator"
import { ContentViewTracker } from "@/components/content-view-tracker"
import ProjectLogo from "@/components/project-logo"

import { DELIVERABLE_ITEMS } from "@/lib/deliverables-config"
import { UnderDevelopmentBadge } from "@/components/wip/under-development-badge"
import { requireModule } from "@/modules/guard"
import { getSiteSettings } from "@/lib/settings"

export const revalidate = 3600 // Revalidate every hour

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "Metadata" })

  return {
    title: t("title"),
    description: t("description"),
    openGraph: {
      siteName: t("siteName"),
      title: t("title"),
      description: t("description"),
      locale: locale,
    },
  }
}

export default async function HomePage() {
  requireModule("home")
  const t = await getTranslations("Home")
  const tDeliverables = await getTranslations()
  const commonT = await getTranslations("Common")
  const locale = await getLocale()

  const getHref = (href: string) => {
    if (href.startsWith("http") || href.startsWith("#")) {
      return href
    }
    return `/${locale}${href}`
  }

  const [partners, settings] = await Promise.all([getPartners(locale), getSiteSettings()])

  // All deliverables for the homepage
  const featuredDeliverables = DELIVERABLE_ITEMS

  return (
    <>
      {/* Hero Section */}
      <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden">
        <GradientBackground
          colors={["#2d6a30", "#4a9e4e", "#7cbe3c", "#a7d86c"]}
          className="opacity-20"
        />

        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-accent/5 to-primary/15" />
          <div className="absolute inset-0 bg-linear-to-b from-background/50 via-background/70 to-background" />
          <div className="absolute inset-0 backdrop-blur-sm" />
        </div>

        <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8 text-center items-center justify-center">
          {/* Header band: Erasmus logo | project logo | project number */}
          <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-6 md:gap-4 mb-10">
            <div className="flex md:justify-start justify-center">
              <Image
                src="/Erasmus/Erasmus+_Logo.svg"
                alt="Erasmus+"
                width={180}
                height={60}
                className="h-14 w-auto object-contain"
                priority
              />
            </div>
            <div className="flex justify-center">
              <ProjectLogo className="w-36 h-36 md:w-72 md:h-72" />
            </div>
            <div className="flex md:justify-end justify-center text-center md:text-right">
              <div>
                {settings.project.projectNumber && (
                  <p className="text-sm md:text-base font-semibold text-foreground leading-tight">
                    {settings.project.projectNumber}
                  </p>
                )}
                <FadeContent delay={0.3} direction="up">
                  <span className="inline-block px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mt-2 mb-6">
                    {t("heroTag")}
                  </span>
                </FadeContent>
              </div>
            </div>
          </div>

          <BlurText
            text={t("heroSubtitle")}
            className="text-xl md:text-2xl text-muted-foreground max-w-3xl mx-auto mb-10"
            delay={0.6}
          />

          <ContentViewTracker contentId="home" contentType="static_page" />
          <FadeContent delay={0.9} direction="up">
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <div className="inline-flex">
                <Button asChild size="lg" className="text-base">
                  <Link href={getHref("/our-project")}>
                    {t("discoverBtn")}
                    <ArrowRight className="ml-2 w-5 h-5" />
                  </Link>
                </Button>
              </div>

              <div className="inline-flex">
                <Button
                  asChild
                  variant="secondary"
                  size="lg"
                  className="text-base bg-transparent hover:bg-transparent hover:text-primary"
                >
                  <Link href={getHref("/deliverables")}>{t("viewOutputsBtn")}</Link>
                </Button>
              </div>
            </div>
          </FadeContent>
        </div>

        {/* Scroll indicator */}
        <ScrollIndicator />
      </section>

      {/* About Section */}
      <AboutSection
        label={t("about.label")}
        title={t("about.headline")}
        paragraphs={[t("about.text1"), t("about.text2"), t("about.text3"), t("about.text4")]}
        imageSrc="/branding/logo.png"
        imageAlt="Project Logo"
        ctaLabel={t("about.learnMore")}
        ctaHref="/our-project"
      />

      {/* Latest Activities Section */}
      <FeaturedActivitiesSection locale={locale} />

      {/* Upcoming Events Section */}
      <UpcomingEventsSection locale={locale} />

      {/* Featured Deliverables Section */}
      <section className="py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-muted/30 -skew-y-3 transform origin-top-left scale-110 z-0" />

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <ScrollReveal>
            <div className="text-center mb-12">
              <span className="text-primary font-medium mb-4 block">{t("deliverables.label")}</span>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
                {t("deliverables.headline")}
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">{t("deliverables.desc")}</p>
            </div>
          </ScrollReveal>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {featuredDeliverables.map((item, index) => (
              <ScrollReveal key={item.id} delay={index * 0.15}>
                <ActivityFeaturedCard
                  title={tDeliverables(item.titleKey)}
                  description={tDeliverables(item.descKey)}
                  href={item.deliverablesHref}
                  images={item.images} // Placeholders as deliverables don't have galleries yet
                  badge={
                    item.isWip ? (
                      <UnderDevelopmentBadge
                        label={commonT("underDevelopment")}
                        size="sm"
                        variant="default"
                      />
                    ) : undefined
                  }
                  i18n={{
                    viewDetails: t("deliverables.viewDetails") || "View details",
                  }}
                />
              </ScrollReveal>
            ))}
          </div>

          <div className="text-center mt-12">
            <Button asChild variant="outline">
              <Link href={getHref("/deliverables")}>
                {t("deliverables.viewAll")}
                <ArrowRight className="ml-2 w-4 h-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Partners Section */}
      <PartnersLogoRow
        label={t("partners.label")}
        title={t("partners.headline")}
        description={t("partners.desc")}
        partners={partners}
        maxVisible={6}
        viewAllHref="/partners"
        viewAllLabel={t("partners.viewAll")}
      />

      {/* CTA Section */}
      <CtaSection
        title={t("cta.title")}
        description={t("cta.desc")}
        withGradient={true}
        withBackground={false}
        padding="lg"
        actions={[
          {
            label: t("cta.download"),
            href: "/deliverables",
            icon: <Download className="mr-2 w-5 h-5" />,
            iconPosition: "left",
          },
          {
            label: t("cta.contact"),
            href: "/contact",
            variant: "outline",
            icon: <Users className="mr-2 w-5 h-5" />,
            iconPosition: "left",
          },
        ]}
      />
    </>
  )
}
