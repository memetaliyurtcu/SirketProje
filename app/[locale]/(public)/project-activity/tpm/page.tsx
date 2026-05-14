import type { Metadata } from "next"
import Link from "next/link"
import { MapPin, Users, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import SplitText from "@/components/split-text"
import BlurText from "@/components/blur-text"
import FadeContent from "@/components/fade-content"
import ScrollReveal from "@/components/scroll-reveal"
import PageContentRenderer from "@/components/page-content-renderer"
import { getProjectActivities } from "@/lib/data"
import { ContentViewTracker } from "@/components/content-view-tracker"
import { getTranslations } from "next-intl/server"
import { ProjectActivityCard } from "@/components/project-activity-card"

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "TPM" })
  return {
    title: t("heroTitle"),
    description: t("heroSubtitle"),
  }
}

export const revalidate = 3600

export default async function TPMPage() {
  const t = await getTranslations("TPM")

  const meetings = await getProjectActivities("tpm")

  return (
    <>
      <ContentViewTracker contentId="project-activity-tpm" contentType="static_page" />
      {/* Hero Section */}
      <section className="relative py-24 md:py-32 bg-muted/30 text-center flex items-center justify-center overflow-hidden">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center">
          <FadeContent delay={0.1} direction="up">
            <Link
              href="/project-activity"
              className="inline-flex items-center text-primary hover:text-primary/80 text-sm font-medium mb-6"
            >
              {t("backLink")}
            </Link>
          </FadeContent>

          <SplitText
            text={t("heroTitle")}
            className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6"
            splitType="chars"
            delay={0.2}
          />

          <BlurText
            text={t("heroSubtitle")}
            className="text-xl text-muted-foreground max-w-3xl mb-8"
            delay={0.4}
          />

          <FadeContent delay={0.6} direction="up">
            <div className="flex items-center gap-4 text-muted-foreground">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-primary" />
                <span>{meetings.length} {t("meetingsHeld")}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-primary" />
                <span>{t("acrossCountries")}</span>
              </div>
            </div>
          </FadeContent>
        </div>
      </section>

      {/* CMS Content Section */}


      {/* Meetings Grid */}
      <section className="py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="text-center mb-12">
              <span className="text-primary font-medium mb-4 block">{t("sectionLabel")}</span>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">{t("sectionTitle")}</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                {t("sectionDesc")}
              </p>
            </div>
          </ScrollReveal>

          {meetings.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...meetings].sort((a, b) => ((a as any).sortOrder || 0) - ((b as any).sortOrder || 0)).map((meeting, index) => (
                <ScrollReveal key={meeting.id} delay={index * 0.1}>
                  <ProjectActivityCard activity={meeting} />
                </ScrollReveal>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">{t("noMeetings")}</h3>
                <p className="text-muted-foreground">{t("noMeetingsDesc")}</p>
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <ScrollReveal>
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-6">{t("ctaTitle")}</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto mb-8">
              {t("ctaDesc")}
            </p>
            <div className="flex flex-wrap gap-4 justify-center">
              <Button asChild>
                <Link href="/contact">
                  {t("ctaDesc")}
                  <ArrowRight className="ml-2 w-4 h-4" />
                </Link>
              </Button>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </>
  )
}
