import type { Metadata } from "next"
import Image from "next/image"
import { Calendar, Hash, Info, Globe, Users } from "lucide-react"
import SplitText from "@/components/split-text"
import BlurText from "@/components/blur-text"
import FadeContent from "@/components/fade-content"
import { ContentViewTracker } from "@/components/content-view-tracker"
import { getStats, getPartners } from "@/lib/data"
import { getTranslations } from "next-intl/server"
import { getSiteSettings } from "@/lib/settings"
import { AboutSection } from "@/components/sections/about-section"
import { ObjectivesSection } from "@/components/sections/objectives-section"
import { ProjectInfoCard } from "@/components/sections/project-info-card"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "OurProject" })

  return {
    title: t("heroTitle"),
    description: t("heroSubtitle"),
  }
}

export const revalidate = 0 // Disable caching for immediate updates

export default async function OurProjectPage() {
  const t = await getTranslations("OurProject")

  const [stats, settings, partners] = await Promise.all([
    getStats(),
    getSiteSettings(),
    getPartners(),
  ])

  const formatDuration = () => {
    const { startDate, endDate } = settings.project
    if (startDate && endDate) {
      return `${startDate} – ${endDate}`
    }
    return "—"
  }

  const partnerCountries = [...new Set(partners.map((p) => p.country).filter(Boolean))] as string[]

  const projectInfo = {
    number: settings.project.projectNumber,
    title: settings.project.projectTitle,
    duration: formatDuration(),
    fundingProgram: settings.project.fundingProgram,
    coordinator: settings.project.coordinator,
    countries: partnerCountries,
  }

  const objectivesRaw = t.raw("objectives.items") as Array<{ title: string; desc: string }>
  const objectives = objectivesRaw || []

  return (
    <>
      <ContentViewTracker contentId="our-project" contentType="static_page" />
      {/* Hero Section */}
      <section className="relative py-24 md:py-32 text-center flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0">
          <Image
            src="/branding/logo.png"
            alt="Project Logo"
            fill
            className="object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-linear-to-b from-background via-background/90 to-background" />
        </div>

        <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center">
          <FadeContent delay={0.1} direction="up">
            <span className="inline-block px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
              {t("heroTag")}
            </span>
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

          <FadeContent delay={0.6} direction="up">
            <div className="flex flex-wrap gap-6 text-sm text-muted-foreground justify-center">
              <div>
                <span className="font-semibold text-foreground">{t("duration")}:</span>{" "}
                {projectInfo.duration}
              </div>
              <div>
                <span className="font-semibold text-foreground">{t("partnersLabel")}:</span>{" "}
                {stats.partners} {t("organizationsLabel")}
              </div>
              <div>
                <span className="font-semibold text-foreground">{t("countriesLabel")}:</span>{" "}
                {stats.countries}
              </div>
            </div>
          </FadeContent>
        </div>
      </section>

      {/* Project Information */}
      <ProjectInfoCard
        label={t("specificationsLabel")}
        title={t("infoTitle")}
        items={[
          {
            icon: <Hash className="w-4 h-4" />,
            label: t("projectNumber"),
            value: projectInfo.number,
          },
          {
            icon: <Info className="w-4 h-4" />,
            label: t("projectTitle"),
            value: projectInfo.title,
          },
          {
            icon: <Calendar className="w-4 h-4" />,
            label: t("duration"),
            value: projectInfo.duration,
          },
          {
            icon: <Globe className="w-4 h-4" />,
            label: t("fundingProgramme"),
            value: projectInfo.fundingProgram,
          },
          {
            icon: <Users className="w-4 h-4" />,
            label: t("coordinator"),
            value: projectInfo.coordinator,
          },
          {
            icon: <Globe className="w-4 h-4" />,
            label: t("partnerCountries"),
            value: projectInfo.countries,
          },
        ]}
        columns={2}
      />

      {/* Overview Section */}
      <AboutSection
        id="overview"
        label={t("overview.label")}
        title={t("overview.headline")}
        paragraphs={[t("overview.text1"), t("overview.text2"), t("overview.text3")]}
        imageSrc="/branding/logo.png"
        imageAlt="Project Logo"
        reversed={true}
      />

      {/* Objectives Section */}
      <ObjectivesSection
        id="objectives"
        label={t("objectives.label")}
        title={t("objectives.headline")}
        description={t("objectives.desc")}
        objectives={objectives.map((obj) => ({ title: obj.title, description: obj.desc }))}
        variant="grid"
        columns={3}
      />
    </>
  )
}
