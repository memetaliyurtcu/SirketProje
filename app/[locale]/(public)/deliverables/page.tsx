import type { Metadata } from "next"
import Link from "next/link"
import { getTranslations, setRequestLocale } from "next-intl/server"
import {
  ArrowRight,
  Book,
  BookOpen,
  ClipboardList,
  CreditCard,
  Dice5,
  FileText,
  Gamepad2,
  Globe,
  GraduationCap,
  Presentation,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import ScrollReveal from "@/components/scroll-reveal"
import AnimatedCard from "@/components/animated-card"
import ImageGallery from "@/components/image-gallery"
import DownloadButton from "@/components/download-button"
import { PageHeader } from "@/components/page-header"
import { ContentViewTracker } from "@/components/content-view-tracker"
import { getDownloads } from "@/lib/data"
import type { Download } from "@/lib/types"
import { DELIVERABLE_ITEMS, WORKSTREAM_CATEGORIES } from "@/lib/deliverables-config"

export const revalidate = 3600

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "deliverables" })
  return {
    title: t("pageTitle"),
    description: t("pageDescription"),
  }
}

const itemIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  GraduationCap,
  Dice5,
  BookOpen,
  Presentation: FileText,
  CreditCard,
  FileText,
  ClipboardList,
}

const langFlags: Record<string, string> = {
  EN: "🇬🇧", DE: "🇩🇪", TR: "🇹🇷", IT: "🇮🇹", ITA: "🇮🇹",
  en: "🇬🇧", de: "🇩🇪", tr: "🇹🇷", it: "🇮🇹",
}

const langNames: Record<string, string> = {
  EN: "English", DE: "Deutsch", TR: "Türkçe", IT: "Italiano", ITA: "Italiano",
  en: "English", de: "Deutsch", tr: "Türkçe", it: "Italiano",
}

const wsColors: Record<string, { gradient: string; accent: string }> = {
  "financial-training": {
    gradient: "from-emerald-500/10 to-teal-500/5 border-emerald-500/20",
    accent: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  "board-game": {
    gradient: "from-blue-500/10 to-indigo-500/5 border-blue-500/20",
    accent: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  },
  "training-program": {
    gradient: "from-amber-500/10 to-orange-500/5 border-amber-500/20",
    accent: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
}

// Firestore download categories that belong to each workstream
const workstreamCategories: Record<string, string[]> = {
  "board-game": ["game-board", "game-cards", "game-instructions", "balance-sheet"],
  "financial-training": ["training-module"],
  "training-program": ["practical-guide"],
}

const subCatConfig: Record<string, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
  "game-board": { label: "Game Board", icon: Dice5 },
  "game-cards": { label: "Cards", icon: CreditCard },
  "game-instructions": { label: "Instructions", icon: Book },
  "balance-sheet": { label: "Balance Sheet", icon: ClipboardList },
  "training-module": { label: "Training Modules", icon: GraduationCap },
  "practical-guide": { label: "Practical Guides", icon: FileText },
}

interface DownloadGroup {
  family: string
  title: string
  category: string
  versions: Download[]
}

function groupByFamily(downloads: Download[]): DownloadGroup[] {
  const map = new Map<string, Download[]>()
  for (const dl of downloads) {
    const key = dl.assetFamily || dl.id
    const arr = map.get(key) || []
    arr.push(dl)
    map.set(key, arr)
  }
  const groups: DownloadGroup[] = []
  for (const [family, versions] of map) {
    const baseTitle = versions[0].title.replace(/\s*\([A-Z]{2,3}\)\s*$/i, "")
    groups.push({
      family,
      title: baseTitle,
      category: versions[0].category,
      versions: versions.sort((a, b) => a.language.localeCompare(b.language)),
    })
  }
  return groups
}

export default async function DeliverablesPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)

  const t = await getTranslations({ locale })
  const tDeliverables = await getTranslations({ locale, namespace: "deliverables" })
  const tDownloads = await getTranslations({ locale, namespace: "Downloads" })
  const tCommon = await getTranslations({ locale, namespace: "Common" })

  const getHref = (href: string) => `/${locale}${href}`

  const downloads = await getDownloads(undefined, undefined, locale)
  const allGroups = groupByFamily(downloads)

  const totalMaterials = downloads.length

  return (
    <div className="min-h-screen pb-16">
      <ContentViewTracker contentId="deliverables-page" contentType="static_page" />

      <PageHeader title={tDeliverables("pageTitle")} description={tDeliverables("pageDescription")} />

      {/* Quick stats */}
      <section className="py-8 -mt-8 relative z-10">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap justify-center gap-6">
            <div className="flex items-center gap-3 px-5 py-3 rounded-xl bg-card border border-border/50 shadow-sm">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Globe className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-bold text-lg text-foreground">{WORKSTREAM_CATEGORIES.length}</p>
                <p className="text-xs text-muted-foreground">Workstreams</p>
              </div>
            </div>
            <div className="flex items-center gap-3 px-5 py-3 rounded-xl bg-card border border-border/50 shadow-sm">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <FileText className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-bold text-lg text-foreground">{totalMaterials}</p>
                <p className="text-xs text-muted-foreground">{tDownloads("totalDownloads")}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 px-5 py-3 rounded-xl bg-card border border-border/50 shadow-sm">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Globe className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-bold text-lg text-foreground">4</p>
                <p className="text-xs text-muted-foreground">{tDownloads("languages")}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Workstreams */}
      <section className="py-8">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          {WORKSTREAM_CATEGORIES.map((ws, wsIdx) => {
            const colors = wsColors[ws.id] || wsColors["financial-training"]
            const WsIcon = ws.icon

            // Matching deliverable items (from config) — overview of what this workstream produces
            const items = DELIVERABLE_ITEMS.filter((it) => it.workstream === ws.id)

            // Download families that each item pulls in inline (handbooks
            // belonging to the activity). These are lifted out of the generic
            // sub-category grid below to avoid orphan 1-language cards.
            const attachedByItem = new Map<string, DownloadGroup[]>()
            const attachedFamilies = new Set<string>()
            for (const item of items) {
              const families = item.attachedAssetFamilies || []
              if (families.length === 0) continue
              const groups = allGroups.filter((g) => families.includes(g.family))
              if (groups.length === 0) continue
              attachedByItem.set(item.id, groups)
              for (const g of groups) attachedFamilies.add(g.family)
            }

            // Matching download groups (from Firestore) — grouped by Firestore category.
            // Skip families already shown inline on item cards.
            const catIds = workstreamCategories[ws.id] || []
            const wsGroups = allGroups.filter(
              (g) => catIds.includes(g.category) && !attachedFamilies.has(g.family),
            )
            const byCat = new Map<string, DownloadGroup[]>()
            for (const g of wsGroups) {
              const arr = byCat.get(g.category) || []
              arr.push(g)
              byCat.set(g.category, arr)
            }
            const totalInWs = wsGroups.reduce((s, g) => s + g.versions.length, 0)

            return (
              <div key={ws.id} id={ws.id} className="scroll-mt-24">
                {/* Workstream header */}
                <ScrollReveal>
                  <div className={`rounded-2xl bg-gradient-to-r ${colors.gradient} border p-6 md:p-8 mb-8`}>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                      <div className={`w-14 h-14 rounded-xl ${colors.accent} flex items-center justify-center shrink-0`}>
                        <WsIcon className="w-7 h-7" />
                      </div>
                      <div className="flex-1">
                        <h2 className="text-2xl font-bold text-foreground">{t(ws.titleKey)}</h2>
                        <p className="text-muted-foreground mt-1">{t(ws.descKey)}</p>
                      </div>
                      {totalInWs > 0 && (
                        <Badge variant="secondary" className="self-start sm:self-center text-sm">
                          {totalInWs} {totalInWs === 1 ? tDownloads("item") : tDownloads("items")}
                        </Badge>
                      )}
                    </div>
                  </div>
                </ScrollReveal>

                {/* Printing Instructions — shown at the top of the board-game section */}
                {ws.id === "board-game" && (
                  <ScrollReveal>
                    <Card className="mb-10 border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10 overflow-hidden">
                      <CardContent className="p-6 md:p-8">
                        <div className="flex items-start gap-4 mb-6">
                          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                            <Gamepad2 className="w-6 h-6 text-primary" />
                          </div>
                          <div>
                            <h3 className="text-2xl font-bold text-foreground">{tDownloads("printingInstructions.title")}</h3>
                            <p className="text-muted-foreground mt-1">{tDownloads("printingInstructions.subtitle")}</p>
                          </div>
                        </div>
                        <div className="grid sm:grid-cols-2 gap-3 mb-6">
                          {[
                            { emoji: "🎲", key: "gameBoard" },
                            { emoji: "🃏", key: "cards" },
                            { emoji: "📄", key: "instructions" },
                            { emoji: "💰", key: "balanceSummary" },
                          ].map((item) => (
                            <div
                              key={item.key}
                              className="flex items-start gap-3 p-3 rounded-lg bg-background/60 border border-border/30"
                            >
                              <span className="text-xl shrink-0">{item.emoji}</span>
                              <p className="text-sm text-foreground">
                                {tDownloads(`printingInstructions.${item.key}` as any)}
                              </p>
                            </div>
                          ))}
                        </div>
                        <div className="space-y-3">
                          <div className="flex items-start gap-3 p-3 rounded-lg bg-background/40">
                            <span className="text-lg shrink-0">💡</span>
                            <p className="text-sm text-muted-foreground">{tDownloads("printingInstructions.tip")}</p>
                          </div>
                          <div className="flex items-start gap-3 p-3 rounded-lg bg-green-500/5 border border-green-500/10">
                            <span className="text-lg shrink-0">🌱</span>
                            <p className="text-sm text-green-700 dark:text-green-400">{tDownloads("printingInstructions.greenTip")}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </ScrollReveal>
                )}

                {/* Items overview — what this workstream produces.
                    Keep single-column so each activity card gets a full row;
                    the card itself is split left (meta) / right (attachments). */}
                {items.length > 0 && (
                  <div className="grid grid-cols-2 gap-5 mb-10">
                    {items.map((item, idx) => {
                      const ItemIcon = itemIcons[item.iconName] || FileText
                      const attached = attachedByItem.get(item.id) || []
                      return (
                        <ScrollReveal key={item.id} delay={idx * 0.08}>
                          <AnimatedCard className="h-full">
                            <Card className="h-full border-border/50 hover:border-primary/30 hover:shadow-lg transition-all overflow-hidden">
                              <CardContent className="p-0">
                                <Link
                                  href={getHref(`/deliverables/${item.id}`)}
                                  className="group block"
                                >
                                  <div className="flex">
                                    <div className={`w-1.5 shrink-0 bg-gradient-to-b ${colors.gradient}`} />
                                    <div className="flex-1 p-5">
                                      <div className="flex items-start gap-4">
                                        <div className={`w-11 h-11 rounded-xl ${colors.accent} flex items-center justify-center shrink-0`}>
                                          <ItemIcon className="w-5 h-5" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                          <div className="flex items-center gap-2 mb-1">
                                            <h3 className="font-bold text-foreground group-hover:text-primary transition-colors truncate">
                                              {t(item.titleKey)}
                                            </h3>
                                            {item.isWip && (
                                              <Badge
                                                variant="outline"
                                                className="text-[10px] shrink-0 border-yellow-500/30 text-yellow-600 dark:text-yellow-400"
                                              >
                                                {tCommon("underDevelopment")}
                                              </Badge>
                                            )}
                                          </div>
                                          <p className="text-sm text-muted-foreground line-clamp-3">
                                            {t(item.descKey)}
                                          </p>
                                          {item.tags && item.tags.length > 0 && (
                                            <div className="flex flex-wrap gap-1.5 mt-3">
                                              {item.tags.slice(0, 3).map((tag) => (
                                                <span
                                                  key={tag}
                                                  className="px-2 py-0.5 bg-muted rounded text-[10px] font-medium text-muted-foreground"
                                                >
                                                  {tag}
                                                </span>
                                              ))}
                                            </div>
                                          )}
                                          <div className="flex items-center gap-1 mt-3 text-xs font-medium text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                                            {tDeliverables("cta.viewDetails")} <ArrowRight className="w-3 h-3" />
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </Link>
                                {/* Attached handbooks — nested inside the card but
                                    outside the <Link> so download clicks don't
                                    trigger navigation. */}
                                {attached.length > 0 && (
                                  <div className="border-t border-border/40 bg-muted/20 px-5 py-3 space-y-2">
                                    {attached.map((group) => (
                                      <div key={group.family} className="flex items-center flex-wrap gap-2">
                                        <div className="flex items-center gap-1.5 text-xs font-medium text-foreground shrink-0">
                                          <FileText className="w-3.5 h-3.5 text-primary" />
                                          {group.title}
                                        </div>
                                        <div className="flex flex-wrap gap-1.5">
                                          {group.versions.map((ver) => {
                                            const flag = langFlags[ver.language] || ""
                                            const name = langNames[ver.language] || ver.language
                                            return (
                                              <DownloadButton
                                                key={ver.id}
                                                downloadId={ver.id}
                                                fileName={ver.fileName || ver.title}
                                                variant="outline"
                                                size="sm"
                                                className="h-7 px-2 gap-1 text-[11px]"
                                              >
                                                <span>{flag}</span>
                                                <span>{name}</span>
                                              </DownloadButton>
                                            )
                                          })}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </CardContent>
                            </Card>
                          </AnimatedCard>
                        </ScrollReveal>
                      )
                    })}
                  </div>
                )}

                {/* Board Game preview — only under board-game workstream */}
                {ws.id === "board-game" && (
                  <ScrollReveal>
                    <div className="mb-10">
                      <h3 className="text-xl font-semibold text-foreground mb-2 flex items-center gap-2">
                        <Gamepad2 className="w-5 h-5 text-primary" />
                        Game Preview
                      </h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        See what the board game materials look like before downloading.
                      </p>
                      <ImageGallery
                        images={[
                          { src: "/placeholder.svg", alt: "Game Board" },
                          { src: "/placeholder.svg", alt: "Game Rules" },
                          { src: "/placeholder.svg", alt: "Profession Cards" },
                          { src: "/placeholder.svg", alt: "Profession Card (Sample)" },
                          { src: "/placeholder.svg", alt: "Task Cards" },
                          { src: "/placeholder.svg", alt: "Task Card (Sample)" },
                          { src: "/placeholder.svg", alt: "Balance Summary" },
                          { src: "/placeholder.svg", alt: "Financial Report" },
                        ]}
                        columns={4}
                        className="gap-3"
                      />
                    </div>
                  </ScrollReveal>
                )}

                {/* Download materials for this workstream, grouped by sub-category — hidden when empty */}
                {totalInWs > 0 && (
                  <div>
                    <h3 className="mb-6 text-xl font-semibold text-foreground flex items-center gap-2">
                      <FileText className="w-5 h-5 text-primary" />
                      {tDownloads("heroTitle")}
                    </h3>
                    {/* Sub-categories laid out in an auto-fill grid so small
                        buckets (Cards, Instructions, Balance Sheet…) sit
                        side-by-side on wide screens instead of stacking and
                        wasting horizontal space. */}
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(340px,1fr))] gap-6 items-start">
                      {[...byCat.entries()].map(([cat, groups]) => {
                        const catConf = subCatConfig[cat]
                        const CatIcon = catConf?.icon || FileText
                        return (
                          <div
                            key={cat}
                            className="rounded-xl border border-border/50 bg-card/50 p-4"
                          >
                            {byCat.size > 1 && (
                              <div className="flex items-center gap-2 mb-3 ml-0.5">
                                <CatIcon className="w-4 h-4 text-muted-foreground" />
                                <h4 className="text-sm font-semibold text-foreground uppercase tracking-wide">
                                  {catConf?.label || cat}
                                </h4>
                                <Badge variant="secondary" className="ml-auto text-[10px]">
                                  {groups.reduce((s, g) => s + g.versions.length, 0)}
                                </Badge>
                              </div>
                            )}
                            <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3">
                              {groups.map((group, gIdx) => (
                              <ScrollReveal key={group.family} delay={wsIdx * 0.03 + gIdx * 0.05}>
                                <AnimatedCard className="h-full">
                                  <Card className="h-full border-border/50 hover:border-primary/30 hover:shadow-md transition-all">
                                    <CardHeader className="pb-3">
                                      <CardTitle className="text-base leading-snug flex items-center gap-2">
                                        <Globe className="w-4 h-4 text-primary shrink-0" />
                                        {group.title}
                                      </CardTitle>
                                      <CardDescription className="text-xs">
                                        {tDownloads("availableIn")} {group.versions.length} {tDownloads("languages")}
                                      </CardDescription>
                                    </CardHeader>
                                    <CardContent className="pt-0">
                                      <div className="grid grid-cols-2 gap-2">
                                        {group.versions.map((ver) => {
                                          const flag = langFlags[ver.language] || ""
                                          const name = langNames[ver.language] || ver.language
                                          return (
                                            <DownloadButton
                                              key={ver.id}
                                              downloadId={ver.id}
                                              fileName={ver.fileName || ver.title}
                                              variant="outline"
                                              size="sm"
                                              className="w-full justify-start gap-2 text-xs h-9"
                                            >
                                              <span>{flag}</span>
                                              <span className="truncate">{name}</span>
                                            </DownloadButton>
                                          )
                                        })}
                                      </div>
                                    </CardContent>
                                  </Card>
                                </AnimatedCard>
                              </ScrollReveal>
                            ))}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

              </div>
            )
          })}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="py-16 bg-muted/30 mt-8">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <ScrollReveal>
            <h2 className="text-2xl font-bold text-foreground mb-3">{tDownloads("importantInfo.title")}</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto mb-6">{tDownloads("importantInfo.text")}</p>
            <Button asChild>
              <Link href={getHref("/contact")}>
                {t("Contact.heroTitle")}
                <ArrowRight className="ml-2 w-4 h-4" />
              </Link>
            </Button>
          </ScrollReveal>
        </div>
      </section>
    </div>
  )
}
