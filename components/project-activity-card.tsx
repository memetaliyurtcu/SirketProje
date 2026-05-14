import Link from "next/link"
import { SafeImage } from "@/components/safe-image"
import { format, isValid } from "date-fns"
import { Calendar, MapPin, ArrowRight, Beaker } from "lucide-react"
import { useTranslations } from "next-intl"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import AnimatedCard from "@/components/animated-card"
import type { ProjectActivity } from "@/lib/types"
import { cn } from "@/lib/utils"

// Helper to safely format dates, handling invalid/missing values
function safeFormatDate(date: Date | string | null | undefined, formatStr: string): string | null {
  if (!date) return null

  // Handle Firestore Timestamp-like objects
  const dateObj = typeof date === 'object' && 'toDate' in date
    ? (date as { toDate: () => Date }).toDate()
    : new Date(date)

  if (!isValid(dateObj)) return null

  return format(dateObj, formatStr)
}

interface ProjectActivityCardProps {
  activity: ProjectActivity
  className?: string
}

export function ProjectActivityCard({ activity, className }: ProjectActivityCardProps) {
  const t = useTranslations('ProjectActivityCard')

  const getCategoryLabel = (category: string) => {
    const categoryMap: Record<string, string> = {
      'tpm': t('categories.tpm'),
      'seminar': t('categories.seminar'),
      'multiplier-event': t('categories.multiplierEvent'),
      'material-development': t('categories.materialDevelopment'),
      'testing-phase': t('categories.testingPhase'),
      'training-workshop': t('categories.trainingWorkshop'),
    }
    return categoryMap[category] || category.charAt(0).toUpperCase() + category.slice(1)
  }

  return (
    <AnimatedCard className={cn("h-full", className)}>
      <Card className="h-full overflow-hidden border-border/50 hover:shadow-lg transition-all flex flex-col bg-card">
        <div className="relative aspect-16/10 bg-muted">
          {activity.coverImage ? (
            <SafeImage
              src={activity.coverImage}
              alt={activity.title}
              fill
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
          <Badge className="absolute top-4 left-4 bg-primary text-primary-foreground">
            {getCategoryLabel(activity.category)}
          </Badge>
        </div>
        <CardHeader>
          <h3 className="font-semibold text-lg text-foreground line-clamp-2">{activity.title}</h3>
        </CardHeader>
        <CardContent className="grow pt-0">
          <div className="flex items-center gap-2 text-muted-foreground text-sm mb-2">
            <Calendar className="w-4 h-4" />
            {activity.dateTBD ? (
              <span className="bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 px-2 py-0.5 rounded text-xs font-medium">
                {t('dateTBD')}
              </span>
            ) : (
                safeFormatDate(activity.date, "MMMM d, yyyy") || (
                  <span className="bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 px-2 py-0.5 rounded text-xs font-medium">
                    {t('dateTBD')}
                  </span>
                )
            )}
          </div>
          <div className="text-muted-foreground text-sm mb-4">
            {activity.location || (
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                <span className="bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 px-2 py-0.5 rounded text-xs font-medium">
                  {t('locationTBD')}
                </span>
              </div>
            )}
          </div>
          <p className="text-muted-foreground text-sm line-clamp-3">{activity.description}</p>
        </CardContent>
        <CardFooter>
          <Button asChild variant="ghost" className="w-full">
            <Link href={`/project-activity/${activity.slug}`}>
              {t('viewDetails')}
              <ArrowRight className="ml-2 w-4 h-4" />
            </Link>
          </Button>
        </CardFooter>
      </Card>
    </AnimatedCard>
  )
}

