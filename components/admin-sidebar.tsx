"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Leaf } from "lucide-react"
import { cn } from "@/lib/utils"
import { useAuth } from "./auth-provider"
import { useTranslations } from "next-intl"
import { getAdminSidebarEntries } from "@/modules/registry"
import { getIcon } from "@/modules/icons"

export default function AdminSidebar() {
  const pathname = usePathname()
  const { isAdmin } = useAuth()
  const t = useTranslations("Admin")

  // Driven by the module registry — entries come from each enabled
  // module's manifest and are sorted by `order`. Editors see only the
  // "main" section; admins see admin-only entries too.
  const allEntries = getAdminSidebarEntries()
  const visible = isAdmin ? allEntries : allEntries.filter((e) => e.section === "main")

  return (
    <aside className="fixed inset-y-0 left-0 z-50 w-64 bg-card border-r border-border hidden lg:block">
      <div className="flex flex-col h-full">
        <div className="h-16 flex items-center px-6 border-b border-border">
          <Link href="/admin" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Leaf className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-bold text-lg text-foreground">{t("title")}</span>
          </Link>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {visible.map((item) => {
            const Icon = getIcon(item.icon)
            const isActive =
              pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href))
            return (
              <Link
                key={item.id}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon className="w-5 h-5" />
                {t(`nav.${item.label}`)}
              </Link>
            )
          })}
        </nav>

        <div className="p-4 border-t border-border">
          <Link href="/" className="text-sm text-muted-foreground hover:text-primary transition-colors">
            ← {t("viewPublicSite")}
          </Link>
        </div>
      </div>
    </aside>
  )
}
