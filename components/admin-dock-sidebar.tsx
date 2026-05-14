'use client'

import { useRouter, usePathname } from '@/i18n/routing'
import { Home, UserCircle } from 'lucide-react'
import { useAuth } from './auth-provider'
import { Dock, type DockItem } from '@/components/dock'
import { useTranslations } from 'next-intl'
import { getAdminSidebarEntries } from '@/modules/registry'
import { getIcon } from '@/modules/icons'

export default function AdminDockSidebar() {
  const router = useRouter()
  const pathname = usePathname()
  const { sessionUser, loading } = useAuth()
  const t = useTranslations('Admin')

  // Don't show dock on login/denied pages or if not authenticated
  const isAuthPage = pathname === '/admin/login' || pathname === '/admin/denied'
  if (loading || !sessionUser || isAuthPage) {
    return null
  }

  // Driven by the module registry — entries come from each enabled
  // module's manifest. Admins see every entry; editors see only the
  // "main" section. Profile is appended last so it always sits at the
  // end of the dock (it's a per-user concern, not a module).
  const all = getAdminSidebarEntries()
  const visible =
    sessionUser.role === 'admin' ? all : all.filter((e) => e.section === 'main')
  const navItems = [
    ...visible.map((e) => ({
      name: t(`nav.${e.label}`),
      href: e.href,
      icon: getIcon(e.icon),
    })),
    { name: 'Profile', href: '/admin/profile', icon: UserCircle },
  ]

  // Convert to Dock items format
  const dockItems: DockItem[] = [
    // Home button at start
    {
      icon: <Home className="w-5 h-5" />,
      label: t('viewPublicSite'),
      onClick: () => router.push('/'),
      isActive: false,
    },
    // Navigation items
    ...navItems.map((item) => {
      const isActive = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href))
      const IconComponent = item.icon

      return {
        icon: <IconComponent className="w-5 h-5" />,
        label: item.name,
        onClick: () => router.push(item.href),
        isActive,
      }
    }),
  ]

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 hidden lg:block">
      <Dock
        items={dockItems}
        magnification={1.4}
        distance={120}
      />
    </div>
  )
}
