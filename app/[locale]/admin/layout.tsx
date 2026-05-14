import type React from "react"
import type { Metadata } from "next"
import { AuthProvider } from "@/components/auth-provider"
import { AdminLayoutContent } from "@/components/admin-layout-content"
import { requireModule } from "@/modules/guard"

export const metadata: Metadata = {
  title: {
    default: "Admin Dashboard",
    template: "%s | Admin",
  },
  description: "Content Management System",
  robots: "noindex, nofollow",
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Gate the entire /admin tree — disabling `admin-core` (small profile)
  // 404s every admin route.
  requireModule("admin-core")
  return (
    <AuthProvider>
      <AdminLayoutContent>{children}</AdminLayoutContent>
    </AuthProvider>
  )
}
