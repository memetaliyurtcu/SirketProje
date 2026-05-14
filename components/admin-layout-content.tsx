'use client'

import type React from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { useAuth } from '@/components/auth-provider'
import AdminDockSidebar from '@/components/admin-dock-sidebar'
import AdminHeader from '@/components/admin-header'
import { Loader2, ShieldX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslations } from 'next-intl'

// Routes that only admins can access
const adminOnlyRoutes = [
  '/admin/users',
  '/admin/audit-logs',
  '/admin/history',
  '/admin/revisions',
  '/admin/analytics',
  '/admin/messages',
]

// Check if current path is admin-only
function isAdminOnlyRoute(pathname: string): boolean {
  return adminOnlyRoutes.some(route => pathname === route || pathname.startsWith(route + '/'))
}

export function AdminLayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { sessionUser, loading, isAdmin, isEditor } = useAuth()
  const t = useTranslations('Admin')

  // Auth pages (login, denied) get minimal layout
  const isAuthPage = pathname === '/admin/login' || pathname === '/admin/denied'

  // Check if this is an admin-only route that editors shouldn't access
  const isRestrictedRoute = isAdminOnlyRoute(pathname)
  const editorAccessingAdminRoute = isEditor && !isAdmin && isRestrictedRoute

  // Show loading spinner while checking auth (but not on auth pages)
  if (loading && !isAuthPage) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-muted-foreground">{t('loading')}</p>
        </div>
      </div>
    )
  }

  // Show minimal layout for unauthenticated users or auth pages
  if (!sessionUser || isAuthPage) {
    return (
      <div className="min-h-screen bg-muted/30">
        {children}
      </div>
    )
  }

  // Show access denied for editors trying to access admin-only routes
  if (editorAccessingAdminRoute) {
    return (
      <div className="min-h-screen bg-muted/30">
        <AdminHeader />
        <main className="p-6 pb-24">
          <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
            <ShieldX className="w-16 h-16 text-destructive" />
            <h1 className="text-2xl font-bold">{t('accessDenied.title')}</h1>
            <p className="text-muted-foreground text-center max-w-md">
              {t('accessDenied.message')}
            </p>
            <Button onClick={() => router.push('/admin')} variant="default">
              {t('accessDenied.goToDashboard')}
            </Button>
          </div>
        </main>
        <AdminDockSidebar />
      </div>
    )
  }

  // Full layout for authenticated users
  return (
    <div className="min-h-screen bg-muted/30">
      <AdminHeader />
      <main className="p-6 pb-24">{children}</main>
      <AdminDockSidebar />
    </div>
  )
}
