import { redirect } from "next/navigation"

// Downloads has been merged into /deliverables (Results).
// Preserve the old URL for bookmarks and external links by redirecting.
export default async function DownloadsRedirectPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  redirect(`/${locale}/deliverables`)
}
