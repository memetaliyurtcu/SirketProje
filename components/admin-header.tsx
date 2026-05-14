"use client"

import { useState, useEffect } from "react"
import { useRouter, usePathname } from "@/i18n/routing"
import Link from "next/link"
import { useLocale } from "next-intl"
import { signOut } from "firebase/auth"
import { useTheme } from "next-themes"
import {
  Menu,
  LogOut,
  User,
  Settings,
  Sun,
  Moon,
  Search,
  Command,
  ExternalLink,
  Home,
  ChevronRight,
} from "lucide-react"
import { auth } from "@/lib/client"
import { useAuth } from "@/components/auth-provider"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import AdminSidebarMobile from "@/components/admin-sidebar-mobile"
import AdminSearch from "@/components/admin-search"
import { LanguageSwitcher } from "./LanguageSwitcher"

// Breadcrumb mappings
const breadcrumbLabels: Record<string, string> = {
  admin: "Dashboard",
  pages: "Pages",
  partners: "Partners",
  publications: "Publications",
  downloads: "Downloads",
  events: "Events",
  messages: "Messages",
  users: "Users",
  "project-activity": "Project Activity",
  settings: "Settings",
  new: "New",
}

function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => setMounted(true), [])

  if (!mounted) {
    return (
      <Button variant="ghost" size="icon" className="w-9 h-9">
        <Sun className="w-4 h-4" />
      </Button>
    )
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      className="w-9 h-9"
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
    >
      {theme === "dark" ? (
        <Sun className="w-4 h-4" />
      ) : (
        <Moon className="w-4 h-4" />
      )}
      <span className="sr-only">Toggle theme</span>
    </Button>
  )
}

function Breadcrumbs({ pathname }: { pathname: string }) {
  const segments = pathname.split("/").filter(Boolean)
  const locale = useLocale();

  const getHref = (href: string) => {
    if (href.startsWith("http") || href.startsWith("#")) {
      return href;
    }
    if (href === "/") return `/${locale}`;
    return `/${locale}${href}`;
  };

  if (segments.length <= 1) return null

  return (
    <div className="hidden md:flex items-center gap-1 text-sm">
      <Link href={getHref("/admin")} className="text-muted-foreground hover:text-foreground transition-colors">
        <Home className="w-4 h-4" />
      </Link>
      {segments.slice(1).map((segment, index) => {
        const path = "/" + segments.slice(0, index + 2).join("/")
        const isLast = index === segments.length - 2
        const label = breadcrumbLabels[segment] || segment.charAt(0).toUpperCase() + segment.slice(1)

        return (
          <div key={path} className="flex items-center gap-1">
            <ChevronRight className="w-4 h-4 text-muted-foreground/50" />
            {isLast ? (
              <span className="font-medium text-foreground">{label}</span>
            ) : (
                <Link href={getHref(path)} className="text-muted-foreground hover:text-foreground transition-colors">
                {label}
              </Link>
            )}
          </div>
        )
      })}
    </div>
  )
}


export default function AdminHeader() {
  const { user, sessionUser } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const locale = useLocale();

  const getHref = (href: string) => {
    if (href.startsWith("http") || href.startsWith("#")) {
      return href;
    }
    if (href === "/") return `/${locale}`;
    return `/${locale}${href}`;
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth)
      router.push("/admin/login")
    } catch (error) {
      console.error("Error signing out:", error)
    }
  }

  const initials = user?.email?.substring(0, 2).toUpperCase() || "AD"

  return (
    <header className="sticky top-0 z-40 h-16 bg-background/95 backdrop-blur-md border-b border-border">
      <div className="flex items-center justify-between h-full px-4 lg:px-6">
        {/* Left side */}
        <div className="flex items-center gap-4">
          {/* Mobile Menu */}
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild className="lg:hidden">
              <Button variant="ghost" size="icon">
                <Menu className="w-5 h-5" />
                <span className="sr-only">Open menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-64">
              <AdminSidebarMobile onClose={() => setMobileMenuOpen(false)} />
            </SheetContent>
          </Sheet>

          {/* Breadcrumbs */}
          <Breadcrumbs pathname={pathname || ""} />
        </div>

        {/* Right side */}
        <div className="flex items-center gap-2">
          {/* Admin Search */}
          <AdminSearch />

          {/* View Site Link */}
          <Button variant="ghost" size="sm" className="hidden sm:flex gap-2" asChild>
            <Link href={getHref("/")} target="_blank">
              <ExternalLink className="w-4 h-4" />
              <span className="hidden lg:inline">View Site</span>
            </Link>
          </Button>

          {/* Language Selector */}
          <div className="hidden sm:block">
            <LanguageSwitcher />
          </div>

          {/* Theme Toggle */}
          <ThemeToggle />

          {/* User Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-9 gap-2 pl-2 pr-3">
                <Avatar className="h-7 w-7">
                  <AvatarFallback className="bg-primary/10 text-primary text-xs">{initials}</AvatarFallback>
                </Avatar>
                <div className="hidden lg:flex flex-col items-start">
                  <span className="text-sm font-medium truncate max-w-32">{user?.email?.split("@")[0]}</span>
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{user?.email}</p>
                  <div className="flex items-center gap-2">
                    <p className="text-xs leading-none text-muted-foreground capitalize">{sessionUser?.role || "user"}</p>
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                      {sessionUser?.role === "admin" ? "Admin" : "Editor"}
                    </Badge>
                  </div>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href={getHref("/admin/profile")}>
                  <User className="mr-2 h-4 w-4" />
                  Profile
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={getHref("/admin/settings")}>
                  <Settings className="mr-2 h-4 w-4" />
                  Settings
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href={getHref("/")} target="_blank">
                  <ExternalLink className="mr-2 h-4 w-4" />
                  View Site
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleSignOut} className="text-destructive">
                <LogOut className="mr-2 h-4 w-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
