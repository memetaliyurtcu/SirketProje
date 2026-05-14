import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import {
  ArrowRight,
  Calendar,
  MapPin,
  Megaphone,
  Presentation,
  Users,
} from "lucide-react"
import { NewsletterCard } from "@/components/newsletter-card"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import SplitText from "@/components/split-text"
import FadeContent from "@/components/fade-content"
import ScrollReveal from "@/components/scroll-reveal"
import AnimatedCard from "@/components/animated-card"
import { getEvents, getProjectActivities } from "@/lib/data"
import { ContentViewTracker } from "@/components/content-view-tracker"
import { format } from "date-fns"
import { getTranslations, setRequestLocale } from "next-intl/server"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "Events" })
  return {
    title: t("heroTitle"),
    description: t("heroSubtitle"),
  }
}

export const revalidate = 3600 // Revalidate every hour

// Project-activity categories that read as "news" on this page.
// We intentionally exclude material-development and testing-phase — those are
// production/QA activities, not things a public reader wants in a news feed.
const NEWS_CATEGORIES = [
  "tpm",
  "multiplier-event",
  "training-workshop",
  "seminar",
  "dissemination",
] as const

type NewsCategory = (typeof NEWS_CATEGORIES)[number]

// Normalized shape so events + project activities render through the same card.
type NewsItem = {
  id: string
  slug: string
  title: string
  description: string
  category: string
  date?: Date
  endDate?: Date
  location?: string
  coverImage?: string
  source: "event" | "activity"
}

// Firestore may hand us a Date, a string, a number, or a Timestamp duck-type.
// Coerce everything to a JS Date before we try to compare or sort.
function toJsDate(value: unknown): Date | undefined {
  if (!value) return undefined
  if (value instanceof Date) return isNaN(value.getTime()) ? undefined : value
  if (typeof value === "string" || typeof value === "number") {
    const d = new Date(value)
    return isNaN(d.getTime()) ? undefined : d
  }
  const anyVal = value as { toDate?: () => Date; seconds?: number }
  if (typeof anyVal?.toDate === "function") {
    const d = anyVal.toDate()
    return isNaN(d.getTime()) ? undefined : d
  }
  if (typeof anyVal?.seconds === "number") {
    const d = new Date(anyVal.seconds * 1000)
    return isNaN(d.getTime()) ? undefined : d
  }
  return undefined
}

export default async function EventsPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)

  const t = await getTranslations("Events")
  const tCat = await getTranslations("ProjectActivityCard.categories")

  // Fetch events + project activities in parallel
  const [events, activities] = await Promise.all([
    getEvents(undefined, locale),
    getProjectActivities(undefined, undefined, locale),
  ])

  const newsActivities = activities.filter((a) =>
    NEWS_CATEGORIES.includes(a.category as NewsCategory),
  )

  const items: NewsItem[] = [
    ...events.map(
      (e): NewsItem => ({
        id: e.id,
        slug: e.slug,
        title: e.title,
        description: e.description,
        category: e.category,
        date: toJsDate(e.date),
        endDate: toJsDate(e.endDate),
        location: e.location,
        coverImage: e.coverImage,
        source: "event",
      }),
    ),
    ...newsActivities.map(
      (a): NewsItem => ({
        id: a.id,
        slug: a.slug,
        title: a.title,
        description: a.description,
        category: a.category,
        date: toJsDate(a.date),
        endDate: toJsDate(a.endDate),
        location: a.location,
        coverImage: a.coverImage || a.gallery?.[0],
        source: "activity",
      }),
    ),
  ]

  // Split upcoming / past based on today's date
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // Upcoming: nearest first (ascending). Items without a date are excluded so
  // they don't land at an arbitrary position.
  const upcoming = items
    .filter((i): i is NewsItem & { date: Date } => !!i.date && i.date >= today)
    .sort((a, b) => a.date.getTime() - b.date.getTime())

  // Past: most recent first (descending). Items missing a date sort to the end.
  const past = items
    .filter((i) => !i.date || i.date < today)
    .sort((a, b) => {
      if (!a.date && !b.date) return 0
      if (!a.date) return 1
      if (!b.date) return -1
      return b.date.getTime() - a.date.getTime()
    })

  const categoryIconMap: Record<string, React.ComponentType<{ className?: string }>> = {
    tpm: Users,
    seminar: Presentation,
    "multiplier-event": Megaphone,
    "training-workshop": Presentation,
    dissemination: Megaphone,
  }

  const resolveCategoryLabel = (cat: string): string => {
    // ProjectActivityCard.categories map: tpm | seminar | multiplierEvent | trainingWorkshop | materialDevelopment | testingPhase
    const keyMap: Record<string, string> = {
      tpm: "tpm",
      seminar: "seminar",
      "multiplier-event": "multiplierEvent",
      "training-workshop": "trainingWorkshop",
      dissemination: "multiplierEvent",
    }
    const key = keyMap[cat]
    if (!key) return cat
    const label = tCat(key as any)
    return label && label !== `categories.${key}` ? label : cat
  }

  const buildDetailHref = (item: NewsItem): string =>
    item.source === "activity"
      ? `/${locale}/project-activity/${item.slug}`
      : `/${locale}/events/${item.slug}`

  function formatDateRange(start?: Date, end?: Date): string {
    if (!start) return "Date TBD"
    const startDate = start instanceof Date ? start : new Date(start)
    const endDate = end ? (end instanceof Date ? end : new Date(end)) : undefined
    if (isNaN(startDate.getTime())) return "Date TBD"
    if (!endDate) return format(startDate, "MMMM d, yyyy")
    if (isNaN(endDate.getTime())) return format(startDate, "MMMM d, yyyy")
    const startMonth = format(startDate, "MMMM")
    const endMonth = format(endDate, "MMMM")
    if (startMonth === endMonth && startDate.getFullYear() === endDate.getFullYear()) {
      return `${startMonth} ${startDate.getDate()}-${endDate.getDate()}, ${startDate.getFullYear()}`
    }
    return `${format(startDate, "MMMM d, yyyy")} - ${format(endDate, "MMMM d, yyyy")}`
  }

  function NewsCard({ item, badgeLabel }: { item: NewsItem; badgeLabel?: string }) {
    const CatIcon = categoryIconMap[item.category] || Calendar
    const catLabel = resolveCategoryLabel(item.category)
    return (
      <AnimatedCard className="h-full">
        <Card className="h-full overflow-hidden border-border/50 hover:shadow-lg transition-all">
          <div className="relative aspect-[16/10] bg-muted">
            {item.coverImage ? (
              <Image
                src={item.coverImage}
                alt={item.title}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/5 to-primary/10">
                <img
                  src="/branding/logo-transparent.png"
                  alt="Project Logo"
                  className="w-20 h-20 object-contain opacity-30"
                />
              </div>
            )}
            {badgeLabel && (
              <Badge className="absolute top-4 left-4 bg-primary text-primary-foreground">
                {badgeLabel}
              </Badge>
            )}
            <Badge
              variant="secondary"
              className="absolute top-4 right-4 bg-background/95 backdrop-blur text-foreground flex items-center gap-1"
            >
              <CatIcon className="w-3 h-3" />
              {catLabel}
            </Badge>
          </div>
          <CardHeader>
            <h3 className="font-semibold text-lg text-card-foreground line-clamp-2">{item.title}</h3>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="text-muted-foreground text-sm line-clamp-2 mb-4">{item.description}</p>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Calendar className="w-4 h-4 text-primary" />
                {formatDateRange(item.date, item.endDate)}
              </div>
              {item.location && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="w-4 h-4 text-primary" />
                  {item.location}
                </div>
              )}
            </div>
          </CardContent>
          <CardFooter>
            <Button asChild variant="ghost" className="w-full">
              <Link href={buildDetailHref(item)}>
                {t("viewDetails")}
                <ArrowRight className="ml-2 w-4 h-4" />
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </AnimatedCard>
    )
  }

  return (
    <>
      <ContentViewTracker contentId="events-page" contentType="static_page" />

      {/* Hero */}
      <section className="relative py-24 md:py-32 bg-muted/30 text-center flex items-center justify-center overflow-hidden">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center">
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

          <FadeContent delay={0.4} direction="up">
            <p className="text-xl text-muted-foreground max-w-2xl mb-8">{t("heroSubtitle")}</p>
          </FadeContent>
        </div>
      </section>

      {/* Upcoming */}
      {upcoming.length > 0 && (
        <section className="py-16">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <ScrollReveal>
              <h2 className="text-2xl font-bold text-foreground mb-8">{t("upcoming")}</h2>
            </ScrollReveal>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {upcoming.map((item, i) => (
                <ScrollReveal key={`${item.source}-${item.id}`} delay={i * 0.05}>
                  <NewsCard item={item} badgeLabel={t("upcoming")} />
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Past */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <h2 className="text-2xl font-bold text-foreground mb-8">{t("past")}</h2>
          </ScrollReveal>
          {past.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {past.map((item, i) => (
                <ScrollReveal key={`${item.source}-${item.id}`} delay={i * 0.04}>
                  <NewsCard item={item} />
                </ScrollReveal>
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <Calendar className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-foreground mb-2">{t("noEvents.title")}</h3>
              <p className="text-muted-foreground max-w-md mx-auto">{t("noEvents.desc")}</p>
            </div>
          )}
        </div>
      </section>

      {/* Newsletters */}
      <section id="newsletters" className="py-16 scroll-mt-24">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="text-center mb-10">
              <h2 className="text-3xl font-bold text-foreground mb-3">
                {t("newslettersTitle", { defaultValue: "Newsletters" })}
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                {t("newslettersDesc", { defaultValue: "Download project newsletters in PDF format." })}
              </p>
            </div>
          </ScrollReveal>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 max-w-6xl mx-auto">
            {[1, 2, 3, 4].map((n, idx) => (
              <ScrollReveal key={n} delay={idx * 0.08}>
                <NewsletterCard
                  issueNumber={n}
                  currentLocale={locale}
                  availableLangs={["en", "de", "it", "tr"]}
                  labels={{
                    title: t("newsletter", { defaultValue: "Newsletter" }),
                    issue: t("newsletterIssueLabel", { defaultValue: "Issue" }),
                    open: t("newsletterOpen", { defaultValue: "Open" }),
                    preview: t("newsletterPreview", { defaultValue: "Preview" }),
                    previewTitle: t("newsletterPreviewTitle", { defaultValue: "Preview" }),
                    openInNewTab: t("newsletterOpenInNewTab", { defaultValue: "Open in new tab" }),
                    loadingPreview: t("newsletterLoadingPreview", {
                      defaultValue: "Loading preview…",
                    }),
                    notAvailable: t("germanPending", { defaultValue: "coming soon" }),
                  }}
                />
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
