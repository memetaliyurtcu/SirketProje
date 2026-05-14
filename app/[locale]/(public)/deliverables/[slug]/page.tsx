import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft, ArrowRight, Download, FileText, Globe, ExternalLink, Eye } from "lucide-react"
import ImageGallery from "@/components/image-gallery";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { UnderDevelopmentBadge } from "@/components/wip/under-development-badge";
import ScrollReveal from "@/components/scroll-reveal";
import {
  DELIVERABLE_ITEMS,
  getDeliverableById,
  WORKSTREAM_CATEGORIES,
} from "@/lib/deliverables-config";
import { getDownloads } from "@/lib/data";

export async function generateStaticParams() {
  return DELIVERABLE_ITEMS.map((item) => ({
    slug: item.id,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale });
  const item = getDeliverableById(slug);
  if (!item) return { title: "Not Found" };

  return {
    title: t(item.titleKey) + " - Results",
    description: t(item.descKey),
  };
}

export default async function DeliverableDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const tCta = await getTranslations("Deliverables");
  const tDel = await getTranslations("deliverables");
  const t = await getTranslations({ locale });
  const item = getDeliverableById(slug);

  if (!item) notFound();

  const getHref = (href: string) => `/${locale}${href}`;

  const title = t(item.titleKey);
  const description = t(item.descKey);

  // Find workstream info
  const ws = WORKSTREAM_CATEGORIES.find((w) => w.id === item.workstream);
  const wsTitle = ws ? t(ws.titleKey) : "";

  // Find sibling items in same workstream
  const siblings = DELIVERABLE_ITEMS.filter(
    (i) => i.workstream === item.workstream && i.id !== item.id
  );

  // Fetch related downloads by workstream category mapping
  const wsDownloadCats: Record<string, string[]> = {
    "financial-training": ["training-module"],
    "board-game": ["game-board", "game-cards", "game-instructions", "balance-sheet"],
    "training-program": ["practical-guide"],
  };
  const relatedCats = wsDownloadCats[item.workstream] || [];
  const allDownloads = await getDownloads(undefined, undefined, locale);
  const relatedDownloads = allDownloads.filter((d) => relatedCats.includes(d.category));

  // Group downloads by assetFamily
  const dlGroups = new Map<string, typeof relatedDownloads>();
  for (const dl of relatedDownloads) {
    const key = dl.assetFamily || dl.id;
    const arr = dlGroups.get(key) || [];
    arr.push(dl);
    dlGroups.set(key, arr);
  }

  const langFlags: Record<string, string> = { EN: "🇬🇧", DE: "🇩🇪", TR: "🇹🇷", IT: "🇮🇹", ITA: "🇮🇹" };

  const hasImages = item.images && item.images.length > 0 && !item.images.every((i) => i.includes("placeholder"));

  return (
    <div className="min-h-screen pb-16">
      {/* Hero */}
      <div className="relative bg-muted/30 pt-12 pb-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <Link
            href={getHref("/deliverables")}
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-8 text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            {tCta("cta.backToDeliverables")}
          </Link>

          <div className="flex flex-col lg:flex-row gap-8 items-start">
            {/* Left: Info */}
            <div className="flex-1 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {wsTitle && (
                  <Badge variant="secondary" className="text-xs">
                    {wsTitle}
                  </Badge>
                )}
                {item.isWip && (
                  <UnderDevelopmentBadge
                    label={tCta("underDevelopment")}
                    size="sm"
                    variant="secondary"
                  />
                )}
              </div>

              <h1 className="text-3xl md:text-4xl font-bold text-foreground">
                {title}
              </h1>

              <p className="text-lg text-muted-foreground max-w-2xl">
                {description}
              </p>

              {/* Tags */}
              {item.tags && item.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {item.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-3 py-1 bg-muted rounded-full text-xs font-medium text-muted-foreground"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

            </div>

            {/* Right: Image */}
            <div className="w-full lg:w-96 shrink-0">
              {hasImages ? (
                <div className="rounded-2xl overflow-hidden shadow-xl ring-1 ring-border/50">
                  <div className="relative aspect-[4/3] bg-muted">
                    <Image
                      src={item.images[0]}
                      alt={title}
                      fill
                      className="object-cover"
                    />
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl overflow-hidden shadow-xl ring-1 ring-border/50 bg-gradient-to-br from-primary/5 to-primary/10">
                  <div className="aspect-[4/3] flex items-center justify-center">
                    <div className="text-center p-8">
                      <Globe className="w-16 h-16 text-primary/30 mx-auto mb-4" />
                      <p className="text-sm text-muted-foreground">Available in EN, DE, TR, IT</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-10">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Related Downloads */}
            {dlGroups.size > 0 && (
              <ScrollReveal>
                <Card className="border-border/50 shadow-lg">
                  <CardContent className="p-6 md:p-8">
                    <h2 className="text-xl font-bold text-foreground mb-1 flex items-center gap-2">
                      <Download className="w-5 h-5 text-primary" />
                      Downloads
                    </h2>
                    <p className="text-sm text-muted-foreground mb-5">
                      {relatedDownloads.length} files in {new Set(relatedDownloads.map(d => d.language)).size} languages
                    </p>

                    <div className="space-y-4">
                      {[...dlGroups.entries()].map(([family, versions]) => {
                        const baseTitle = versions[0].title.replace(/\s*\([A-Z]{2,3}\)\s*$/i, "");
                        return (
                          <div key={family} className="rounded-lg border border-border/40 p-4">
                            <p className="font-semibold text-sm text-foreground mb-3">{baseTitle}</p>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              {versions
                                .sort((a, b) => a.language.localeCompare(b.language))
                                .map((ver) => (
                                  <a
                                    key={ver.id}
                                    href={ver.storagePath || "#"}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border/30 hover:border-primary/40 hover:bg-muted/30 transition-all group text-sm"
                                  >
                                    <span>{langFlags[ver.language] || "📄"}</span>
                                    <span className="font-medium text-foreground group-hover:text-primary transition-colors">{ver.language}</span>
                                    <Eye className="w-3 h-3 text-muted-foreground group-hover:text-primary ml-auto transition-colors" />
                                  </a>
                                ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </ScrollReveal>
            )}

            {/* Gallery */}
            {hasImages && item.images.length > 1 && (
              <ScrollReveal>
                <Card className="border-border/50 shadow-lg">
                  <CardContent className="p-6 md:p-8">
                    <h2 className="text-xl font-bold text-foreground mb-4">Gallery</h2>
                    <ImageGallery
                      images={item.images.map((src, i) => ({
                        src,
                        alt: `${title} ${i + 1}`,
                      }))}
                      columns={3}
                      className="gap-3"
                    />
                  </CardContent>
                </Card>
              </ScrollReveal>
            )}

            {/* WIP Notice */}
            {item.isWip && (
              <ScrollReveal>
                <Card className="border-yellow-500/20 bg-yellow-500/5">
                  <CardContent className="p-6">
                    <UnderDevelopmentBadge
                      label={tCta("underDevelopment")}
                      size="sm"
                      variant="outline"
                      className="mb-3"
                    />
                    <p className="text-sm text-muted-foreground">
                      This material is currently being developed and will be available for download soon.
                      Check back later or contact us for more information.
                    </p>
                  </CardContent>
                </Card>
              </ScrollReveal>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Info */}
            <ScrollReveal>
              <Card className="border-border/50 shadow-lg">
                <CardContent className="p-6 space-y-4">
                  <h3 className="font-bold text-foreground">Details</h3>
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Workstream</span>
                      <span className="font-medium">{wsTitle}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Status</span>
                      <Badge variant={item.isWip ? "secondary" : "default"} className="text-xs">
                        {item.isWip ? "In Development" : "Available"}
                      </Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Languages</span>
                      <span className="font-medium">EN, DE, TR, IT</span>
                    </div>
                  </div>

                  <div className="pt-2">
                    {relatedDownloads.length > 0 ? (
                      <Button asChild className="w-full" size="sm">
                        <Link href={getHref("/downloads")}>
                          <Download className="w-4 h-4 mr-2" />
                          {relatedDownloads.length} Downloads
                        </Link>
                      </Button>
                    ) : (
                      <Button asChild className="w-full" size="sm" variant="outline">
                        <Link href={getHref("/downloads")}>
                          <Download className="w-4 h-4 mr-2" />
                          All Downloads
                        </Link>
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </ScrollReveal>

            {/* Related Items */}
            {siblings.length > 0 && (
              <ScrollReveal>
                <Card className="border-border/50 shadow-lg">
                  <CardContent className="p-6">
                    <h3 className="font-bold text-foreground mb-4">Related Materials</h3>
                    <div className="space-y-2">
                      {siblings.map((sib) => (
                        <Link
                          key={sib.id}
                          href={getHref(`/deliverables/${sib.id}`)}
                          className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors group"
                        >
                          <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4 text-primary" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors truncate">
                              {t(sib.titleKey)}
                            </p>
                          </div>
                          <ArrowRight className="w-3 h-3 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                        </Link>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </ScrollReveal>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
