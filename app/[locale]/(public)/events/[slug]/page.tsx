import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Calendar, MapPin, ArrowLeft } from "lucide-react"
import { SocialShare } from "@/components/social-share"
import ImageGallery from "@/components/image-gallery"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import FadeContent from "@/components/fade-content"
import ScrollReveal from "@/components/scroll-reveal"
import { getEventBySlug, getEvents } from "@/lib/data"
import { format } from "date-fns"
import QuillContentViewer from "@/components/quill-content-viewer"
import { ContentViewTracker } from "@/components/content-view-tracker"
import { getTranslations } from "next-intl/server"

// ... imports

interface EventPageProps {
  params: Promise<{ slug: string; locale: string }>
}

export async function generateMetadata({ params }: EventPageProps): Promise<Metadata> {
  const { slug } = await params
  const event = await getEventBySlug(slug)
  const t = await getTranslations({ locale: (await params).locale, namespace: "EventDetail" })

  if (!event) {
    return { title: t("notFound") }
  }

  return {
    title: event.title,
    description: event.description,
  }
}

export async function generateStaticParams() {
  try {
    const events = await getEvents()
    return events.map((event) => ({ slug: event.slug }))
  } catch (error) {
    console.error("Error generating static params for events:", error)
    return []
  }
}

export const revalidate = 3600

function buildEventJsonLd(event: Awaited<ReturnType<typeof getEventBySlug>>, locale: string) {
  if (!event) return null
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? ""
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.description,
    startDate: event.date instanceof Date ? event.date.toISOString() : event.date,
    endDate: event.endDate instanceof Date ? event.endDate?.toISOString() : event.endDate,
    location: event.location ? { "@type": "Place", name: event.location } : undefined,
    image: event.coverImage,
    url: `${siteUrl}/${locale}/events/${event.slug}`,
  }
}

export default async function EventPage({ params }: EventPageProps) {
  const { slug, locale } = await params
  const event = await getEventBySlug(slug)
  const t = await getTranslations({ locale, namespace: "EventDetail" })

  if (!event) {
    notFound()
  }

  const jsonLd = buildEventJsonLd(event, locale)

  function formatDateRange(start?: Date, end?: Date): string {
    if (!start) return "Date TBD"

    // Ensure start is a Date object
    const startDate = start instanceof Date ? start : new Date(start)
    if (!end) return format(startDate, "MMMM d, yyyy")

    // Ensure end is a Date object
    const endDate = end instanceof Date ? end : new Date(end)

    const startMonth = format(startDate, "MMMM")
    const endMonth = format(endDate, "MMMM")

    if (startMonth === endMonth && startDate.getFullYear() === endDate.getFullYear()) {
      return `${startMonth} ${startDate.getDate()}-${endDate.getDate()}, ${startDate.getFullYear()}`
    }
    return `${format(startDate, "MMMM d, yyyy")} - ${format(endDate, "MMMM d, yyyy")}`
  }

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd)
              .replace(/</g, "\\u003c")
              .replace(/>/g, "\\u003e"),
          }}
        />
      )}
      {/* Hero */}
      <ContentViewTracker contentId={event.id} contentType="event" />
      <section className="relative py-20 md:py-28 bg-muted/30">
        {event.coverImage && (
          <div className="absolute inset-0">
            <Image
              src={event.coverImage}
              alt={event.title}
              fill
              className="object-cover opacity-20"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-background/50 to-background" />
          </div>
        )}

        <div className="relative container mx-auto px-4 sm:px-6 lg:px-8">
          <FadeContent delay={0.1} direction="up">
            <Button variant="ghost" size="sm" className="mb-6" asChild>
              <Link href="/events">
                <ArrowLeft className="mr-2 w-4 h-4" />
                {t("backLink")}
              </Link>
            </Button>

            <div className="flex flex-wrap gap-2 mb-4">
              <Badge variant="outline">{event.category}</Badge>
            </div>

            <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-6">{event.title}</h1>

            <div className="flex flex-wrap gap-6 text-muted-foreground mb-6">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary" />
                {formatDateRange(event.date, event.endDate)}
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-primary" />
                {event.location}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 mt-2">
              <Button className="w-full sm:w-auto" disabled={!event.date}>
                <Calendar className="w-4 h-4 mr-2" />
                {t("addToCalendar")}
              </Button>
              <SocialShare
                url={`${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/${locale}/events/${event.slug}`}
                title={event.title}
                description={event.description}
              />
            </div>
          </FadeContent>
        </div>
      </section>

      {/* Content */}
      <section className="py-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <ScrollReveal>
              <h2 className="text-2xl font-bold text-foreground mb-4">{t("descriptionLabel")}</h2>
              <p className="text-muted-foreground leading-relaxed">
                {event.description}
              </p>
            </ScrollReveal>

            {event.content && (
              <div className="mt-8">
                <QuillContentViewer content={event.content} />
              </div>
            )}

            {/* Gallery */}
            {event.gallery && event.gallery.length > 0 && (
              <ScrollReveal delay={0.1}>
                <h2 className="text-2xl font-bold text-foreground mt-12 mb-6">{t("galleryLabel")}</h2>
                <ImageGallery
                  images={event.gallery.map((src, i) => ({
                    src,
                    alt: `${t("galleryImageAlt")} ${i + 1}`,
                  }))}
                  columns={3}
                  className="gap-4"
                />
              </ScrollReveal>
            )}
          </div>
        </div>
      </section>
    </>
  )
}
