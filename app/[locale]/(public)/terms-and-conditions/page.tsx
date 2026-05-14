import type { Metadata } from "next"
import Link from "next/link"
import { FileCheck, ExternalLink, Gavel, Globe, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import FadeContent from "@/components/fade-content"
import ScrollReveal from "@/components/scroll-reveal"
import { ContentViewTracker } from "@/components/content-view-tracker"
import { getTranslations } from "next-intl/server"

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "TermsConditions" })

  return {
    title: t("heroTitle"),
    description: t("heroSubtitle"),
  }
}

export default async function TermsPage({
  params
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "TermsConditions" })

  const sections = t.raw("sections") as Record<string, { title: string; content: string }>
  const sectionKeys = Object.keys(sections).sort((a, b) => parseInt(a) - parseInt(b))

  return (
    <>
      <ContentViewTracker contentId="terms-conditions" contentType="static_page" />
      {/* Hero Section */}
      <section className="relative py-20 md:py-28 bg-muted/30 text-center flex items-center justify-center overflow-hidden">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center">
          <FadeContent delay={0.1} direction="up">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-6">
              <FileCheck className="w-8 h-8 text-primary" />
            </div>
          </FadeContent>

          <FadeContent delay={0.2} direction="up">
            <h1 className="text-3xl md:text-5xl font-bold text-foreground mb-4">{t("heroTitle")}</h1>
          </FadeContent>

          <FadeContent delay={0.3} direction="up">
            <p className="text-xl text-muted-foreground max-w-2xl mb-6">
              {t("heroSubtitle")}
            </p>
          </FadeContent>

          <FadeContent delay={0.4} direction="up">
            <p className="text-sm text-muted-foreground">
              {t("lastUpdated")}
            </p>
          </FadeContent>
        </div>
      </section>

      {/* Content */}
      <section className="py-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl">
          <div className="space-y-8">
            {sectionKeys.map((key, index) => (
              <ScrollReveal key={key} delay={index * 0.1}>
                <Card className="border-border/50">
                  <CardHeader>
                    <CardTitle className="text-xl">{sections[key].title}</CardTitle>
                  </CardHeader>
                  <CardContent className="text-muted-foreground leading-relaxed">
                    {sections[key].content}
                  </CardContent>
                </Card>
              </ScrollReveal>
            ))}

            <ScrollReveal>
              <div className="grid md:grid-cols-2 gap-6">
                <Card className="border-border/50">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        <Gavel className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-foreground mb-2">{t("additionalInfo.governingLawTitle")}</h3>
                        <p className="text-muted-foreground text-sm">
                          {t("additionalInfo.governingLawDesc")}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-border/50">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        <Globe className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-foreground mb-2">{t("additionalInfo.externalLinksTitle")}</h3>
                        <p className="text-muted-foreground text-sm">
                          {t("additionalInfo.externalLinksDesc")}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </ScrollReveal>

            <ScrollReveal>
              <Card className="border-primary/20 bg-primary/5">
                <CardContent className="p-8">
                  <div className="flex items-start gap-4">
                    <Badge variant="secondary" className="shrink-0">{t("euFunding.badge")}</Badge>
                    <div>
                      <h3 className="font-semibold text-foreground mb-3">{t("euFunding.title")}</h3>
                      <p className="text-muted-foreground text-sm leading-relaxed">
                        {t("euFunding.content")}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </ScrollReveal>

            <div className="text-center pt-8">
              <h3 className="text-xl font-semibold mb-4">{t("ctaTitle")}</h3>
              <p className="text-muted-foreground mb-6">
                {t("ctaDesc")}
              </p>
              <div className="flex justify-center gap-4">
                <Button asChild>
                  <Link href="/contact">
                    {t("contactUs")}
                    <ArrowRight className="ml-2 w-4 h-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/privacy-policy">{t("privacyLink")}</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
