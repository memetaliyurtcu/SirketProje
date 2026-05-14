import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import { Target, BookOpen, GraduationCap, Dice5, ArrowRight, Download } from "lucide-react"
import { ObjectivesSection } from "@/components/sections/objectives-section"
import { CtaSection } from "@/components/sections/cta-section"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import SplitText from "@/components/split-text"
import BlurText from "@/components/blur-text"
import FadeContent from "@/components/fade-content"
import ScrollReveal from "@/components/scroll-reveal"
import AnimatedCard from "@/components/animated-card"
import { ContentViewTracker } from "@/components/content-view-tracker"
import { getTranslations } from "next-intl/server"

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "GoalsPage" })
  return {
    title: t("objectivesTitle"),
    description: t("objectivesDesc"),
  }
}

export const revalidate = 3600


export default async function GoalsPage({
  params
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "GoalsPage" })

  const objectives = [
    {
      id: 1,
      title: t("objectives.1.title"),
      description: t("objectives.1.desc"),
      icon: Target,
    },
    {
      id: 2,
      title: t("objectives.2.title"),
      description: t("objectives.2.desc"),
      icon: Target,
    },
    {
      id: 3,
      title: t("objectives.3.title"),
      description: t("objectives.3.desc"),
      icon: Target,
    },
    {
      id: 4,
      title: t("objectives.4.title"),
      description: t("objectives.4.desc"),
      icon: Target,
    },
    {
      id: 5,
      title: t("objectives.5.title"),
      description: t("objectives.5.desc"),
      icon: Target,
    },
  ]

  const outputs = [
    {
      title: t("outputs.outputOne.title"),
      description: t("outputs.outputOne.desc"),
      icon: GraduationCap,
      status: t("status.inProgress"),
      image: "/placeholder.svg",
      color: "from-emerald-500/10 to-teal-500/5 border-emerald-500/20",
      accent: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      href: "/deliverables/output-one",
    },
    {
      title: t("outputs.boardGame.title"),
      description: t("outputs.boardGame.desc"),
      icon: Dice5,
      status: t("status.completed"),
      image: "/placeholder.svg",
      color: "from-blue-500/10 to-indigo-500/5 border-blue-500/20",
      accent: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
      href: "/deliverables/board-game",
    },
    {
      title: t("outputs.manageMoney.title"),
      description: t("outputs.manageMoney.desc"),
      icon: BookOpen,
      status: t("status.inDevelopment"),
      image: "/placeholder.svg",
      color: "from-amber-500/10 to-orange-500/5 border-amber-500/20",
      accent: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
      href: "/deliverables/manage-money",
    },
  ]

  return (
    <>
      <ContentViewTracker contentId="goals" contentType="static_page" />
      {/* Hero Section */}
      <section className="relative py-24 md:py-32 bg-muted/30 text-center flex items-center justify-center overflow-hidden">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center">
          <FadeContent delay={0.1} direction="up">
            <Link
              href="/our-project"
              className="inline-flex items-center text-primary hover:text-primary/80 text-sm font-medium mb-6"
            >
              {t("backLink")}
            </Link>
          </FadeContent>

          <SplitText
            text={t("heroTitle")}
            className="text-4xl md:text-6xl font-bold text-foreground mb-6"
            splitType="chars"
            delay={0.2}
          />

          <BlurText
            text={t("heroSubtitle")}
            className="text-xl text-muted-foreground max-w-3xl mb-8"
            delay={0.4}
          />
        </div >
      </section >

      {/* Objectives Section */}
      <ObjectivesSection
        label={t("objectivesLabel")}
        title={t("objectivesTitle")}
        description={t("objectivesDesc")}
        objectives={objectives}
        variant="list"
        numbered={true}
        withBackground={false}
      />

      {/* Outputs Section */}
      <section className="py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="text-center mb-12">
              <span className="text-primary font-medium mb-4 block">{t("outputsLabel")}</span>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">{t("outputsTitle")}</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">{t("outputsDesc")}</p>
            </div>
          </ScrollReveal>

          <div className="space-y-8 max-w-5xl mx-auto">
            {outputs.map((output, idx) => {
              const Icon = output.icon
              const isReversed = idx % 2 !== 0
              return (
                <ScrollReveal key={idx} delay={idx * 0.1}>
                  <Card className={`overflow-hidden border bg-gradient-to-r ${output.color} hover:shadow-lg transition-all`}>
                    <div className={`flex flex-col ${isReversed ? "md:flex-row-reverse" : "md:flex-row"}`}>
                      {/* Image */}
                      <div className="relative w-full md:w-72 h-48 md:h-auto shrink-0">
                        <Image
                          src={output.image}
                          alt={output.title}
                          fill
                          className="object-cover"
                        />
                      </div>

                      {/* Content */}
                      <CardContent className="flex-1 p-6 md:p-8 flex flex-col justify-center">
                        <div className="flex items-center gap-3 mb-3">
                          <div className={`w-10 h-10 rounded-xl ${output.accent} flex items-center justify-center shrink-0`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <Badge variant="secondary" className={`${output.accent} border-0 text-xs`}>
                            {output.status}
                          </Badge>
                        </div>

                        <h3 className="text-xl font-bold text-foreground mb-2">{output.title}</h3>
                        <p className="text-muted-foreground text-sm leading-relaxed mb-4">{output.description}</p>

                        <div className="flex gap-3">
                          <Button asChild size="sm" variant="outline">
                            <Link href={`/${locale}${output.href}`}>
                              {t("experimentation")}
                              <ArrowRight className="w-4 h-4 ml-1" />
                            </Link>
                          </Button>
                          <Button asChild size="sm" variant="ghost">
                            <Link href={`/${locale}/downloads`}>
                              <Download className="w-4 h-4 mr-1" />
                              Download
                            </Link>
                          </Button>
                        </div>
                      </CardContent>
                    </div>
                  </Card>
                </ScrollReveal>
              )
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <CtaSection
        title={t("ctaTitle")}
        description={t("ctaDesc")}
        actions={[{ label: t("experimentation"), href: "/deliverables" }]}
      />
    </>
  )
}

