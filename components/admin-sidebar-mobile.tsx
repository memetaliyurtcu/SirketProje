"use client"

import { usePathname } from "@/i18n/routing"
import Link from "next/link"
import { useLocale, useTranslations } from "next-intl"
import { Leaf } from "lucide-react"
import { cn } from "@/lib/utils"
import { useAuth } from "./auth-provider"
import { getAdminSidebarEntries } from "@/modules/registry"
import { getIcon } from "@/modules/icons"

interface AdminSidebarMobileProps {
  onClose: () => void
}

export default function AdminSidebarMobile({ onClose }: AdminSidebarMobileProps) {
  const pathname = usePathname()
  const { isAdmin } = useAuth()
  const locale = useLocale()
  const t = useTranslations("Admin")

  const getHref = (href: string) => {
    if (href.startsWith("http") || href.startsWith("#")) return href
    if (href === "/") return `/${locale}`
    return `/${locale}${href}`
  }

  const all = getAdminSidebarEntries()
  const visible = isAdmin ? all : all.filter((e) => e.section === "main")

  return (
    <div className="flex flex-col h-full bg-card">
      <div className="h-16 flex items-center px-6 border-b border-border">
        <Link href={getHref("/admin")} className="flex items-center gap-2" onClick={onClose}>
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
              href={getHref(item.href)}
              onClick={onClose}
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
        <Link
          href={getHref("/")}
          onClick={onClose}
          className="text-sm text-muted-foreground hover:text-primary transition-colors"
        >
          ← {t("viewPublicSite")}
        </Link>
      </div>
    </div>
  )
}
