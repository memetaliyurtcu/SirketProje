import { redirect } from "next/navigation"

// Project Activities has been merged into /events (News).
// The `/project-activity/[slug]` detail pages are still served so existing
// deep links keep working; only the index page redirects to the unified feed.
export default async function ProjectActivityRedirectPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  redirect(`/${locale}/events`)
}
