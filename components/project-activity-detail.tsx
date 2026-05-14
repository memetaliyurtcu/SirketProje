
import Image from "next/image"
import Link from "next/link"
import { format } from "date-fns"
import { Calendar, MapPin, Users, ArrowLeft, Download, FileText, Eye, Clock, Globe } from "lucide-react"
import ImageGallery from "@/components/image-gallery"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import SplitText from "@/components/split-text"
import FadeContent from "@/components/fade-content"
import ScrollReveal from "@/components/scroll-reveal"
import { ContentViewTracker } from "@/components/content-view-tracker"
import type { ProjectActivity } from "@/lib/types"
import { getTranslations } from "next-intl/server"

interface ProjectActivityDetailProps {
    activity: ProjectActivity;
    locale: string;
}

export async function ProjectActivityDetail({ activity, locale }: ProjectActivityDetailProps) {
    const t = await getTranslations({ locale, namespace: "ActivityDetail" })

    const categoryMap: Record<string, { label: string; color: string; bg: string }> = {
        tpm: { label: t("categories.tpm"), color: "bg-blue-500/10 text-blue-700 dark:text-blue-400", bg: "from-blue-500/10 to-blue-600/5" },
        seminar: { label: t("categories.seminar"), color: "bg-purple-500/10 text-purple-700 dark:text-purple-400", bg: "from-purple-500/10 to-purple-600/5" },
        "multiplier-event": { label: t("categories.multiplierEvent"), color: "bg-green-500/10 text-green-700 dark:text-green-400", bg: "from-green-500/10 to-green-600/5" },
        "material-development": { label: t("categories.materialDevelopment"), color: "bg-amber-500/10 text-amber-700 dark:text-amber-400", bg: "from-amber-500/10 to-amber-600/5" },
        "testing-phase": { label: t("categories.testingPhase"), color: "bg-rose-500/10 text-rose-700 dark:text-rose-400", bg: "from-rose-500/10 to-rose-600/5" },
        "training-workshop": { label: t("categories.trainingWorkshop"), color: "bg-teal-500/10 text-teal-700 dark:text-teal-400", bg: "from-teal-500/10 to-teal-600/5" },
    }

    const config = categoryMap[activity.category] || { label: activity.category, color: "bg-muted", bg: "from-muted/30 to-muted/10" }

    const formattedDate = activity.date
        ? (activity.date instanceof Date
            ? format(activity.date, "MMMM d, yyyy")
            : format(new Date(activity.date), "MMMM d, yyyy"))
        : "Date TBD"

    const formattedEndDate = activity.endDate
        ? (activity.endDate instanceof Date
            ? format(activity.endDate, "MMMM d, yyyy")
            : format(new Date(activity.endDate), "MMMM d, yyyy"))
        : null

    const hasContent = activity.content && activity.content.length > 0
    const hasGallery = activity.gallery && activity.gallery.length > 0
    const hasAttachments = activity.attachments && activity.attachments.length > 0

    return (
        <>
            <ContentViewTracker contentId={activity.id} contentType="project_activity" />

            {/* Hero */}
            <section className="relative py-16 md:py-24 overflow-hidden">
                {activity.coverImage && (
                    <div className="absolute inset-0 z-0">
                        <Image
                            src={activity.coverImage}
                            alt={activity.title}
                            fill
                            className="object-cover opacity-15"
                        />
                        <div className="absolute inset-0 bg-gradient-to-b from-background/70 via-background/90 to-background" />
                    </div>
                )}

                <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                    <FadeContent delay={0.1} direction="up">
                        <Link
                            href="/project-activity"
                            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-6 text-sm"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            {t("backLink")}
                        </Link>
                    </FadeContent>

                    <FadeContent delay={0.15} direction="up">
                        <Badge className={`mb-4 ${config.color}`}>
                            {config.label}
                        </Badge>
                    </FadeContent>

                    <SplitText
                        text={activity.title}
                        className="text-3xl md:text-5xl font-bold text-foreground mb-6"
                        splitType="words"
                        delay={0.2}
                    />

                    <FadeContent delay={0.3} direction="up">
                        <p className="text-lg text-muted-foreground max-w-3xl mb-8">
                            {activity.description}
                        </p>
                    </FadeContent>

                    {/* Meta pills */}
                    <FadeContent delay={0.4} direction="up">
                        <div className="flex flex-wrap gap-3">
                            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-card border border-border/50 text-sm shadow-sm">
                                <Calendar className="w-4 h-4 text-primary" />
                                <span>{formattedDate}{formattedEndDate && ` – ${formattedEndDate}`}</span>
                            </div>

                            {activity.location && (
                                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-card border border-border/50 text-sm shadow-sm">
                                    <MapPin className="w-4 h-4 text-primary" />
                                    <span>{activity.location}</span>
                                </div>
                            )}

                            {activity.participants && (
                                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-card border border-border/50 text-sm shadow-sm">
                                    <Users className="w-4 h-4 text-primary" />
                                    <span>{activity.participants} {t("participants")}</span>
                                </div>
                            )}

                            {hasGallery && (
                                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-card border border-border/50 text-sm shadow-sm">
                                    <Globe className="w-4 h-4 text-primary" />
                                    <span>{activity.gallery!.length} photos</span>
                                </div>
                            )}

                            {hasAttachments && (
                                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-card border border-border/50 text-sm shadow-sm">
                                    <FileText className="w-4 h-4 text-primary" />
                                    <span>{activity.attachments!.length} {activity.attachments!.length === 1 ? t("file") : t("files")}</span>
                                </div>
                            )}
                        </div>
                    </FadeContent>
                </div>
            </section>

            {/* Main Content Area */}
            {(hasContent || hasGallery || hasAttachments) && (
                <section className="py-12 md:py-16">
                    <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="grid lg:grid-cols-3 gap-10">

                            {/* Left: Content + Gallery */}
                            <div className="lg:col-span-2 space-y-12">

                                {/* Content blocks */}
                                {hasContent && (
                                    <ScrollReveal>
                                        <div className="space-y-6">
                                            {activity.content!.map((block) => {
                                                const html = block.data.html || block.data.content
                                                if (!html || typeof html !== "string") return null

                                                // Split HTML by h3 tags into sections
                                                const sections = html.split(/<h3>/gi).filter(Boolean)

                                                if (sections.length <= 1) {
                                                    // Single block, no h3 splits
                                                    return (
                                                        <Card key={block.id} className="border-border/50 shadow-lg overflow-hidden">
                                                            <div className={`h-1.5 bg-gradient-to-r ${config.bg}`} />
                                                            <CardContent className="p-6 md:p-8">
                                                                <div
                                                                    className="activity-content"
                                                                    dangerouslySetInnerHTML={{ __html: html }}
                                                                />
                                                            </CardContent>
                                                        </Card>
                                                    )
                                                }

                                                // Multiple h3 sections — render as separate cards
                                                return sections.map((section, sIdx) => {
                                                    // First chunk might not have h3 (content before first heading)
                                                    const hasHeading = sIdx > 0 || html.trimStart().toLowerCase().startsWith("<h3>")
                                                    const sectionHtml = hasHeading ? `<h3>${section}` : section

                                                    // Extract title from h3
                                                    const titleMatch = sectionHtml.match(/<h3>(.*?)<\/h3>/i)
                                                    const title = titleMatch?.[1] || ""
                                                    const bodyHtml = sectionHtml.replace(/<h3>.*?<\/h3>/i, "").trim()

                                                    if (!title && !bodyHtml) return null

                                                    return (
                                                        <ScrollReveal key={`${block.id}-${sIdx}`} delay={sIdx * 0.05}>
                                                            <Card className="border-border/50 shadow-sm hover:shadow-md transition-shadow overflow-hidden">
                                                                {sIdx === 0 && <div className={`h-1 bg-gradient-to-r ${config.bg}`} />}
                                                                <CardContent className="p-6">
                                                                    {title && (
                                                                        <div className="flex items-center gap-3 mb-4">
                                                                            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                                                                                <span className="text-sm font-bold text-primary">{sIdx + 1}</span>
                                                                            </div>
                                                                            <h3 className="text-lg font-bold text-foreground">{title}</h3>
                                                                        </div>
                                                                    )}
                                                                    {bodyHtml && (
                                                                        <div
                                                                            className="activity-content pl-11"
                                                                            dangerouslySetInnerHTML={{ __html: bodyHtml }}
                                                                        />
                                                                    )}
                                                                </CardContent>
                                                            </Card>
                                                        </ScrollReveal>
                                                    )
                                                })
                                            })}
                                        </div>
                                    </ScrollReveal>
                                )}

                                {/* Gallery */}
                                {hasGallery && (
                                    <ScrollReveal>
                                        <h2 className="text-2xl font-bold text-foreground mb-6 flex items-center gap-3">
                                            <Globe className="w-6 h-6 text-primary" />
                                            {t("gallery")}
                                        </h2>
                                        <ImageGallery
                                            images={activity.gallery!.map((src, i) => ({
                                                src,
                                                alt: `${activity.title} - Image ${i + 1}`,
                                            }))}
                                            columns={3}
                                            className="gap-4"
                                        />
                                    </ScrollReveal>
                                )}
                            </div>

                            {/* Right Sidebar */}
                            <div className="space-y-6">
                                {/* Quick Info Card */}
                                <ScrollReveal>
                                    <Card className="border-border/50 shadow-lg sticky top-24">
                                        <CardContent className="p-6 space-y-5">
                                            <h3 className="font-bold text-foreground text-lg">{t("backLink").replace("Back to ", "")}</h3>

                                            <div className="space-y-4">
                                                <div className="flex items-start gap-3">
                                                    <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                                                        <Calendar className="w-4 h-4 text-primary" />
                                                    </div>
                                                    <div>
                                                        <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Date</p>
                                                        <p className="text-sm font-semibold text-foreground">
                                                            {formattedDate}
                                                            {formattedEndDate && <><br />{formattedEndDate}</>}
                                                        </p>
                                                    </div>
                                                </div>

                                                {activity.location && (
                                                    <div className="flex items-start gap-3">
                                                        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                                                            <MapPin className="w-4 h-4 text-primary" />
                                                        </div>
                                                        <div>
                                                            <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Location</p>
                                                            <p className="text-sm font-semibold text-foreground">{activity.location}</p>
                                                        </div>
                                                    </div>
                                                )}

                                                <div className="flex items-start gap-3">
                                                    <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                                                        <Clock className="w-4 h-4 text-primary" />
                                                    </div>
                                                    <div>
                                                        <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Category</p>
                                                        <Badge className={`mt-1 ${config.color}`}>{config.label}</Badge>
                                                    </div>
                                                </div>

                                                {activity.participants && (
                                                    <div className="flex items-start gap-3">
                                                        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                                                            <Users className="w-4 h-4 text-primary" />
                                                        </div>
                                                        <div>
                                                            <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Participants</p>
                                                            <p className="text-sm font-semibold text-foreground">{activity.participants}</p>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="pt-3 border-t border-border/50">
                                                <Button asChild variant="outline" className="w-full" size="sm">
                                                    <Link href="/project-activity">
                                                        <ArrowLeft className="w-4 h-4 mr-2" />
                                                        {t("backToAll")}
                                                    </Link>
                                                </Button>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </ScrollReveal>
                            </div>
                        </div>
                    </div>
                </section>
            )}

            {/* Attachments Section */}
            {hasAttachments && (() => {
                const langFlags: Record<string, string> = { en: "🇬🇧", de: "🇩🇪", tr: "🇹🇷", it: "🇮🇹" }
                const langNames: Record<string, string> = { en: "English", de: "Deutsch", tr: "Türkçe", it: "Italiano" }
                const langColors: Record<string, string> = {
                    en: "from-blue-500/10 to-blue-600/5 border-blue-500/20",
                    de: "from-amber-500/10 to-amber-600/5 border-amber-500/20",
                    tr: "from-red-500/10 to-red-600/5 border-red-500/20",
                    it: "from-emerald-500/10 to-emerald-600/5 border-emerald-500/20",
                    _general: "from-muted/30 to-muted/10 border-border/50",
                }
                const langAccent: Record<string, string> = {
                    en: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
                    de: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
                    tr: "bg-red-500/10 text-red-600 dark:text-red-400",
                    it: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
                    _general: "bg-muted text-muted-foreground",
                }

                const byLang = new Map<string, typeof activity.attachments>()
                for (const att of activity.attachments!) {
                    const lang = att.language || "_general"
                    const arr = byLang.get(lang) || []
                    arr.push(att)
                    byLang.set(lang, arr)
                }

                const hasMultipleLangs = byLang.size > 1 || !byLang.has("_general")
                const totalSize = activity.attachments!.reduce((s, a) => s + (a.fileSize || 0), 0)

                return (
                    <section className="py-12 md:py-16 bg-muted/30">
                        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                            <div className="max-w-6xl mx-auto">
                                <ScrollReveal>
                                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                                        <div>
                                            <h2 className="text-2xl font-bold text-foreground flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                                                    <Download className="w-5 h-5 text-primary" />
                                                </div>
                                                {t("downloads")}
                                            </h2>
                                            {hasMultipleLangs && (
                                                <p className="text-sm text-muted-foreground mt-2 ml-13">
                                                    {byLang.size} {t("languages")} · {activity.attachments!.length} {activity.attachments!.length === 1 ? t("file") : t("files")}
                                                    {totalSize > 0 && ` · ${(totalSize / 1024 / 1024).toFixed(1)} MB`}
                                                </p>
                                            )}
                                        </div>
                                        {hasMultipleLangs && (
                                            <div className="flex gap-2 flex-wrap">
                                                {[...byLang.entries()]
                                                    .sort(([a], [b]) => ["en","de","tr","it","_general"].indexOf(a) - ["en","de","tr","it","_general"].indexOf(b))
                                                    .map(([lang, files]) => (
                                                        <Badge key={lang} variant="outline" className={`${langAccent[lang] || langAccent._general} border-0 gap-1.5`}>
                                                            <span>{langFlags[lang] || "📄"}</span>
                                                            {langNames[lang] || "General"}
                                                            <span className="opacity-60">({files.length})</span>
                                                        </Badge>
                                                    ))}
                                            </div>
                                        )}
                                    </div>
                                </ScrollReveal>

                                {hasMultipleLangs ? (
                                    <div className="space-y-6">
                                        {[...byLang.entries()]
                                            .sort(([a], [b]) => ["en","de","tr","it","_general"].indexOf(a) - ["en","de","tr","it","_general"].indexOf(b))
                                            .map(([lang, files], langIdx) => {
                                                const color = langColors[lang] || langColors._general
                                                const accent = langAccent[lang] || langAccent._general
                                                return (
                                                    <ScrollReveal key={lang} delay={langIdx * 0.08}>
                                                        <Card className={`overflow-hidden border bg-gradient-to-r ${color}`}>
                                                            <div className="px-6 py-4 flex items-center justify-between">
                                                                <div className="flex items-center gap-3">
                                                                    <span className="text-2xl">{langFlags[lang] || "📄"}</span>
                                                                    <div>
                                                                        <h3 className="font-bold text-foreground">{langNames[lang] || "General"}</h3>
                                                                        <p className="text-xs text-muted-foreground">{files.length} {files.length === 1 ? t("file") : t("files")}</p>
                                                                    </div>
                                                                </div>
                                                                <Badge variant="secondary" className={`${accent} border-0 text-xs font-semibold`}>
                                                                    {lang === "_general" ? "ALL" : lang.toUpperCase()}
                                                                </Badge>
                                                            </div>
                                                            <div className="border-t border-border/30">
                                                                {files.map((att, idx) => (
                                                                    <a
                                                                        key={idx}
                                                                        href={att.storagePath}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className={`flex items-center gap-4 px-6 py-3.5 hover:bg-background/60 transition-colors group ${idx > 0 ? "border-t border-border/20" : ""}`}
                                                                    >
                                                                        <span className="w-7 h-7 rounded-full bg-background/80 border border-border/50 flex items-center justify-center text-xs font-bold text-muted-foreground shrink-0">
                                                                            {idx + 1}
                                                                        </span>
                                                                        <div className={`w-9 h-9 rounded-lg ${accent} flex items-center justify-center shrink-0`}>
                                                                            <FileText className="w-4 h-4" />
                                                                        </div>
                                                                        <div className="flex-1 min-w-0">
                                                                            <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors truncate">{att.title}</p>
                                                                            <p className="text-[11px] text-muted-foreground mt-0.5">
                                                                                {att.fileType?.toUpperCase() || "PDF"}
                                                                                {att.fileSize ? ` · ${(att.fileSize / 1024 / 1024).toFixed(1)} MB` : ""}
                                                                            </p>
                                                                        </div>
                                                                        <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground group-hover:text-primary transition-colors shrink-0">
                                                                            <Eye className="w-4 h-4" />
                                                                            <span className="hidden sm:inline">{t("openPdf")}</span>
                                                                        </div>
                                                                    </a>
                                                                ))}
                                                            </div>
                                                        </Card>
                                                    </ScrollReveal>
                                                )
                                            })}
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {activity.attachments!.map((att, index) => (
                                            <ScrollReveal key={index} delay={index * 0.05}>
                                                <a
                                                    href={att.storagePath}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="flex items-center gap-4 p-4 rounded-xl border border-border/50 hover:border-primary/30 hover:bg-muted/20 transition-all group"
                                                >
                                                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                                                        <FileText className="w-5 h-5 text-primary" />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <p className="font-medium text-foreground group-hover:text-primary transition-colors truncate">{att.title}</p>
                                                        <p className="text-xs text-muted-foreground mt-0.5">
                                                            {att.fileType?.toUpperCase() || "PDF"}
                                                            {att.fileSize ? ` · ${(att.fileSize / 1024 / 1024).toFixed(1)} MB` : ""}
                                                        </p>
                                                    </div>
                                                    <div className="flex items-center gap-1.5 text-sm text-muted-foreground group-hover:text-primary transition-colors">
                                                        <Eye className="w-4 h-4" />
                                                        {t("openPdf")}
                                                    </div>
                                                </a>
                                            </ScrollReveal>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </section>
                )
            })()}

            {/* Back Button */}
            <section className="py-12">
                <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    <Button asChild variant="outline" size="lg">
                        <Link href="/project-activity">
                            <ArrowLeft className="w-4 h-4 mr-2" />
                            {t("backToAll")}
                        </Link>
                    </Button>
                </div>
            </section>
        </>
    )
}
