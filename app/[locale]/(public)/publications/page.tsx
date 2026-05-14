import type { Metadata } from "next"
import Link from "next/link"
import { FileText, ArrowRight, ExternalLink, Download, BookOpen } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import ScrollReveal from "@/components/scroll-reveal"
import AnimatedCard from "@/components/animated-card"
import { getPublications } from "@/lib/data"
import { ContentViewTracker } from "@/components/content-view-tracker"
import { PageHeader } from "@/components/page-header"
import { getTranslations, setRequestLocale } from "next-intl/server"

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "Publications" })
  return {
    title: t("heroTitle"),
    description: t("heroSubtitle"),
  }
}

export const revalidate = 3600 // Revalidate every hour

export default async function PublicationsPage({
  params
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)

  const t = await getTranslations("Publications")
  const tCommon = await getTranslations()
  const tNav = await getTranslations("Nav")
  const publications = await getPublications()

  return (
    <div className="min-h-screen pb-16">
      <ContentViewTracker contentId="publications-list" contentType="static_page" />
      {/* Hero Section */}
      <PageHeader
        title={t("heroTitle")}
        description={t("heroSubtitle")}
        badgeText={t("heroTag")}
      />

      {/* Publications List */}
      <section className="py-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">

          {/* Book Section */}
          <div className="mb-16">
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
              {tNav("outputBook")}
              <Badge variant="secondary" className="text-sm font-normal">Work in Progress</Badge>
            </h2>
            <Card className="border-border/50">
              <CardContent className="p-8">
                <div className="flex items-start gap-6">
                  <div className="w-16 h-16 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <BookOpen className="w-8 h-8 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-semibold mb-2">{tNav("outputBookDesc")}</h3>
                    <p className="text-muted-foreground text-lg">
                      {t("noPublications.desc")}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <h2 className="text-3xl font-bold mb-8">{tNav("outputArticles")}</h2>

          {publications.length > 0 ? (
            <div className="space-y-6">
              {publications.map((pub, index) => (
                <ScrollReveal key={pub.id} delay={index * 0.05}>
                  <AnimatedCard>
                    <Card className="border-border/50 hover:border-primary/30 transition-colors">
                      <CardContent className="p-6">
                        <div className="flex flex-col lg:flex-row gap-6">
                          {/* Icon */}
                          <div className="w-14 h-14 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                            <FileText className="w-7 h-7 text-primary" />
                          </div>

                          {/* Content */}
                          <div className="flex-1">
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                              {pub.type && <Badge variant="outline">{pub.type}</Badge>}
                              <span className="text-sm text-muted-foreground">{pub.year}</span>
                            </div>

                            <Link
                              href={`/publications/${pub.slug}`}
                              className="text-lg font-semibold text-foreground hover:text-primary transition-colors block mb-2"
                            >
                              {pub.title}
                            </Link>

                            <p className="text-muted-foreground text-sm mb-3">
                              {pub.authors?.join(", ")}
                            </p>

                            {pub.abstract && (
                              <p className="text-muted-foreground text-sm line-clamp-2 mb-4">
                                {pub.abstract}
                              </p>
                            )}

                            {pub.tags && pub.tags.length > 0 && (
                              <div className="flex flex-wrap items-center gap-2 mb-4">
                                {pub.tags.map((tag) => (
                                  <Badge key={tag} variant="secondary" className="text-xs">
                                    {tag}
                                  </Badge>
                                ))}
                              </div>
                            )}

                            <div className="flex flex-wrap gap-3">
                              <Button asChild variant="outline" size="sm">
                                <Link href={`/publications/${pub.slug}`}>
                                  {t("readMore")}
                                  <ArrowRight className="ml-2 w-4 h-4" />
                                </Link>
                              </Button>
                              {pub.pdfUrl && (
                                <Button variant="ghost" size="sm" asChild>
                                  <a href={pub.pdfUrl} target="_blank" rel="noopener noreferrer">
                                    <Download className="mr-2 w-4 h-4" />
                                    {t("downloadPdf")}
                                  </a>
                                </Button>
                              )}
                              {pub.doi && (
                                <Button variant="ghost" size="sm" asChild>
                                  <a href={`https://doi.org/${pub.doi}`} target="_blank" rel="noopener noreferrer">
                                    <ExternalLink className="mr-2 w-4 h-4" />
                                    {t("doi")}
                                  </a>
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </AnimatedCard>
                </ScrollReveal>
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <FileText className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-foreground mb-2">{t("noPublications.title")}</h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                  {t("noPublications.desc")}
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
