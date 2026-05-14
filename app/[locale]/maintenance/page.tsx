import { getSiteSettings } from "@/lib/settings"
import MaintenanceContent from "@/components/maintenance-content"

interface MaintenancePageProps {
  searchParams: Promise<{ returnTo?: string }>
}

export default async function MaintenancePage({ searchParams }: MaintenancePageProps) {
  const settings = await getSiteSettings()
  const { returnTo } = await searchParams

  return <MaintenanceContent settings={settings} returnTo={returnTo} />
}
