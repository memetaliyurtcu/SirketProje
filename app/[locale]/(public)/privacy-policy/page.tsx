import type { Metadata } from "next"
import Link from "next/link"
import { Shield, HelpCircle, Lock, UserCheck, ArrowRight } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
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
  const t = await getTranslations({ locale, namespace: "PrivacyPolicy" })

  return {
    title: t("heroTitle"),
    description: t("heroSubtitle"),
  }
}

export default async function PrivacyPolicyPage({
  params
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "PrivacyPolicy" })

  // Use .raw() to retrieve the structured object for sections
  const sections = t.raw("sections") as Record<string, { title: string; content: string }>
  const sectionKeys = Object.keys(sections).sort((a, b) => parseInt(a) - parseInt(b))

  return (
    <>
      <ContentViewTracker contentId="privacy-policy" contentType="static_page" />
      {/* Hero Section */}
      <section className="relative py-20 md:py-28 bg-muted/30 text-center flex items-center justify-center overflow-hidden">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center">
          <FadeContent delay={0.1} direction="up">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-6">
              <Shield className="w-8 h-8 text-primary" />
            </div>
          </FadeContent>

          <FadeContent delay={0.2} direction="up">
            <h1 className="text-3xl md:text-5xl font-bold text-foreground mb-4">{t("heroTitle")}</h1>
          </FadeContent>

          <FadeContent delay={0.3} direction="up">
            <p className="text-xl text-muted-foreground max-w-2xl mb-8">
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
              <Card className="border-border/50 bg-muted/30">
                <CardContent className="p-6 md:p-8">
                  <div className="grid gap-6">
                    <div>
                      <h2 className="text-xl font-semibold mb-2 flex items-center gap-2">
                        <Lock className="w-5 h-5 text-primary" />
                        {t("additionalInfo.dataSecurityTitle")}
                      </h2>
                      <p className="text-muted-foreground">
                        {t("additionalInfo.dataSecurityDesc")}
                      </p>
                    </div>

                    <div>
                      <h2 className="text-xl font-semibold mb-2 flex items-center gap-2">
                        <UserCheck className="w-5 h-5 text-primary" />
                        {t("additionalInfo.childrenTitle")}
                      </h2>
                      <p className="text-muted-foreground">
                        {t("additionalInfo.childrenDesc")}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </ScrollReveal>

            <div className="text-center pt-8">
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <HelpCircle className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-4">{t("ctaTitle")}</h3>
              <p className="text-muted-foreground mb-6">
                {t("ctaDesc")}
              </p>
              <div className="flex justify-center gap-4">
                <Button asChild>
                  <Link href="/contact">{t("contactUs")}</Link>
                </Button>
                <Button variant="outline" asChild>
                  <Link href="/terms-and-conditions">{t("termsLink")}</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
