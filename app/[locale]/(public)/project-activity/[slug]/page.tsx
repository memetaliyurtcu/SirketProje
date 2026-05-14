import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getProjectActivityBySlug, getProjectActivities } from "@/lib/data"
import { getTranslations } from "next-intl/server"
import { ProjectActivityDetail } from "@/components/project-activity-detail"

interface PageProps {
  params: Promise<{ slug: string; locale: string }>
}

// Generate static params for all published activities
export async function generateStaticParams() {
  try {
    const activities = await getProjectActivities()
    return activities
      .filter((a) => a.status === "published")
      .map((a) => ({ slug: a.slug }))
  } catch (error) {
    console.error("Error generating static params for project activities:", error)
    return []
  }
}

// Generate metadata
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  try {
    const { slug, locale } = await params
    const activity = await getProjectActivityBySlug(slug)
    const t = await getTranslations({ locale, namespace: "ActivityDetail" })

    if (!activity) {
      return { title: t("notFound") }
    }

    return {
      title: activity.title,
      description: activity.description,
      openGraph: {
        title: activity.title,
        description: activity.description,
        images: activity.coverImage ? [activity.coverImage] : [],
      },
    }
  } catch (error) {
    console.error("Error generating metadata for project activity:", error)
    return { title: "Activity not found" }
  }
}

export default async function ProjectActivityDetailPage({ params }: PageProps) {
  try {
    const { slug, locale } = await params
    const activity = await getProjectActivityBySlug(slug)

    if (!activity || activity.status !== "published") {
      notFound()
    }

    return <ProjectActivityDetail activity={activity} locale={locale} />
  } catch (error) {
    console.error("Error loading project activity:", error)
    notFound()
  }
}
