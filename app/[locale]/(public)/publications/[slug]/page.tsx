import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, Download, ExternalLink, Copy, Quote } from "lucide-react"
import { SocialShare } from "@/components/social-share"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import FadeContent from "@/components/fade-content"
import ScrollReveal from "@/components/scroll-reveal"
import QuillContentViewer from "@/components/quill-content-viewer"
import { getPublicationBySlug } from "@/lib/data"
import DownloadButton from "@/components/download-button"
import { ContentViewTracker } from "@/components/content-view-tracker"

import { getTranslations } from "next-intl/server"

// ... imports

export async function generateMetadata({ params }: { params: Promise<{ slug: string; locale: string }> }): Promise<Metadata> {
  const { slug, locale } = await params
  const publication = await getPublicationBySlug(slug)
  const t = await getTranslations({ locale, namespace: "PublicationDetail" })

  if (!publication) {
    return { title: t("notFound") }
  }

  return {
    title: publication.title,
    description: publication.abstract.substring(0, 160),
  }
}

export default async function PublicationDetailPage({ params }: { params: Promise<{ slug: string; locale: string }> }) {
  const { slug, locale } = await params
  const publication = await getPublicationBySlug(slug)
  const t = await getTranslations({ locale, namespace: "PublicationDetail" })

  if (!publication) {
    notFound()
  }

  // Determine if it has PDF or external link
  const hasPdf = !!(publication.pdfUrl || publication.pdfPath)
  const hasExternalLink = !!publication.externalUrl

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? ""
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ScholarlyArticle",
    name: publication.title,
    abstract: publication.abstract?.substring(0, 500),
    author: publication.authors?.map((name) => ({ "@type": "Person", name })),
    datePublished: String(publication.year),
    keywords: publication.keywords,
    url: `${siteUrl}/${locale}/publications/${publication.slug}`,
    ...(publication.doi ? { sameAs: `https://doi.org/${publication.doi}` } : {}),
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd)
            .replace(/</g, "\\u003c")
            .replace(/>/g, "\\u003e"),
        }}
      />
      {/* Hero Section */}
      <ContentViewTracker contentId={publication.id} contentType="publication" />
      <section className="relative py-24 md:py-32 bg-muted/30 text-center flex items-center justify-center overflow-hidden">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center">
          <FadeContent delay={0.1} direction="up">
            <Button asChild variant="ghost" className="mb-6">
              <Link href="/publications">
                <ArrowLeft className="mr-2 w-4 h-4" />
                {t("backLink")}
              </Link>
            </Button>
          </FadeContent>

          <FadeContent delay={0.2} direction="up">
            <div className="flex flex-wrap gap-2 mb-4">
              <Badge variant="outline">{publication.type}</Badge>
              <Badge variant="secondary">{publication.year}</Badge>
            </div>
          </FadeContent>

          <FadeContent delay={0.3} direction="up">
            <h1 className="text-2xl md:text-4xl font-bold text-foreground mb-6 max-w-4xl">{publication.title}</h1>
          </FadeContent>

          <FadeContent delay={0.4} direction="up">
            <p className="text-lg text-muted-foreground mb-4">
              {publication.authors && publication.authors.join(", ")}
            </p>
          </FadeContent>

          <FadeContent delay={0.5} direction="up">
            <SocialShare
              url={`${siteUrl}/${locale}/publications/${publication.slug}`}
              title={publication.title}
              description={publication.abstract?.substring(0, 160)}
              className="justify-center"
            />
          </FadeContent>
        </div>
      </section>

      {/* Content */}
      <section className="py-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-3 gap-12">
            {/* Main Content */}
            <div className="lg:col-span-2">
              <ScrollReveal>
                <div className="mb-8">
                  <h2 className="text-xl font-semibold text-foreground mb-4">{t("abstractLabel")}</h2>
                  <div className="prose prose-lg max-w-none text-muted-foreground whitespace-pre-line">
                    {publication.abstract}
                  </div>
                </div>
              </ScrollReveal>

              {publication.content && (
                <ScrollReveal>
                  <div className="mb-8">
                    <h2 className="text-xl font-semibold text-foreground mb-4">{t("fullContentLabel")}</h2>
                    <QuillContentViewer content={publication.content} />
                  </div>
                </ScrollReveal>
              )}


              {publication.keywords && publication.keywords.length > 0 && (
                <ScrollReveal>
                  <div className="mb-8">
                    <h2 className="text-xl font-semibold text-foreground mb-4">{t("keywordsLabel")}</h2>
                    <div className="flex flex-wrap gap-2">
                      {publication.keywords.map((keyword) => (
                        <Badge key={keyword} variant="secondary">
                          {keyword}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </ScrollReveal>
              )}

              {publication.citation && (
                <ScrollReveal>
                  <div className="mb-8">
                    <h2 className="text-xl font-semibold text-foreground mb-4">{t("citationLabel")}</h2>
                    <Card className="border-border/50">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <Quote className="w-5 h-5 text-primary shrink-0 mt-1" />
                          <p className="text-muted-foreground text-sm font-mono">{publication.citation}</p>
                        </div>
                        <Button variant="ghost" size="sm" className="mt-3">
                          <Copy className="mr-2 w-4 h-4" />
                          {t("copyCitation")}
                        </Button>
                      </CardContent>
                    </Card>
                  </div>
                </ScrollReveal>
              )}
            </div>

            {/* Sidebar */}
            <div className="lg:col-span-1">
              <ScrollReveal direction="right">
                <Card className="sticky top-24 border-border/50">
                  <CardContent className="p-6">
                    <h3 className="font-semibold text-foreground mb-4">{t("detailsLabel")}</h3>

                    <div className="space-y-4 mb-6">
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">{t("typeLabel")}</p>
                        <p className="font-medium text-foreground">{publication.type}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">{t("yearLabel")}</p>
                        <p className="font-medium text-foreground">{publication.year}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">{t("authorsLabel")}</p>
                        <p className="font-medium text-foreground">
                          {publication.authors && publication.authors.join(", ")}
                        </p>
                      </div>
                      {publication.doi && (
                        <div>
                          <p className="text-sm text-muted-foreground mb-1">{t("doiLabel")}</p>
                          <a
                            href={`https://doi.org/${publication.doi}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline text-sm"
                          >
                            {publication.doi}
                          </a>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      {/* Use our improved DownloadButton for files, or direct link for external */}
                      {publication.pdfPath ? (
                        <div className="w-full">
                          <DownloadButton
                            downloadId={publication.id} 
                            fileName={`${publication.slug}.pdf`}
                          />
                        </div>
                      ) : null}

                      {/* Proper implementation for Publication PDF: */}
                      {publication.pdfUrl && (
                        <Button className="w-full" asChild>
                          <a href={publication.pdfUrl} target="_blank" rel="noopener noreferrer" download>
                            <Download className="mr-2 w-4 h-4" />
                            {t("downloadPdf")}
                          </a>
                        </Button>
                      )}

                      {publication.externalUrl && (
                        <Button variant="outline" className="w-full bg-transparent" asChild>
                          <a href={publication.externalUrl} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="mr-2 w-4 h-4" />
                            {t("viewPublisher")}
                          </a>
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </ScrollReveal>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
