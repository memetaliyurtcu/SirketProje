"use client"

import { useState, useEffect } from "react"
import { usePathname } from "@/i18n/routing"
import Link from "next/link"
import { useLocale, useTranslations } from "next-intl"
import { useTheme } from "next-themes"

import {
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  Mail,
  ArrowRight,
  Sun,
  Moon,
  Handshake,
  Newspaper,
  Trophy,
  Info,
  Users,
  FileText,
  Dice5,
  GraduationCap,
  BookOpen,
} from "lucide-react"
import { Button } from "@/components/ui/button"

import SearchBox from "@/components/search-box"
import { LanguageSwitcher } from "./LanguageSwitcher"
import ProjectLogo from "./project-logo"
import { isModuleEnabled, isAnyModuleEnabled } from "@/modules/registry"

interface NavItem {
  name: string
  href: string
  icon?: any
  description?: string
  children?: NavItem[]
}

interface NavItemProps {
  item: NavItem
  pathname: string
  onClose?: () => void
}

function DesktopNavItem({ item, pathname }: NavItemProps) {
  const [isOpen, setIsOpen] = useState(false)
  const locale = useLocale();
  const hasChildren = "children" in item && item.children
  const isActive = pathname === item.href || pathname?.startsWith(item.href + "/")

  const getHref = (href: string) => {
    if (href.startsWith("http") || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
      return href;
    }
    if (href === "/") return `/${locale}`;
    return `/${locale}${href}`;
  };

  if (hasChildren) {
    return (
      <div
        className="relative"
        onMouseEnter={() => setIsOpen(true)}
        onMouseLeave={() => setIsOpen(false)}
      >
        <Link
          href={getHref(item.href)}
          className={`flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${isActive
            ? "bg-primary/10 text-primary"
            : "text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
        >
          {item.name}
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`} />
        </Link>

        {/* Dropdown Level 2 */}
        {isOpen && (
          <div className="absolute top-full left-0 pt-2 w-72 z-50">
            <div className="bg-background border border-border rounded-xl shadow-xl p-2 animate-in fade-in-0 zoom-in-95 duration-150">
              {item.children?.map((child) => (
                <DesktopSubNavItem key={child.name} item={child} pathname={pathname} />
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  // ... (Leaf node)
  return (
    <Link
      href={getHref(item.href)}
      className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${isActive
        ? "bg-primary/10 text-primary"
        : "text-muted-foreground hover:text-foreground hover:bg-muted"
        }`}
    >
      {item.name}
    </Link>
  )
}

function DesktopSubNavItem({ item, pathname }: { item: NavItem, pathname: string }) {
  const [isFlyoutOpen, setIsFlyoutOpen] = useState(false)
  const locale = useLocale();
  const hasChildren = item.children && item.children.length > 0
  const Icon = item.icon

  const getHref = (href: string) => {
    if (href.startsWith("http") || href.startsWith("#")) {
      return href;
    }
    if (href === "/") return `/${locale}`;
    return `/${locale}${href}`;
  };

  return (
    <div
      className="relative"
      onMouseEnter={() => setIsFlyoutOpen(true)}
      onMouseLeave={() => setIsFlyoutOpen(false)}
    >
      <Link
        href={getHref(item.href)}
        className={`flex items-start gap-3 p-3 rounded-lg transition-colors ${pathname === item.href ? "bg-primary/10" : "hover:bg-muted"
          }`}
      >
        {Icon && (
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <Icon className="w-4 h-4 text-primary" />
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <span className="font-medium text-foreground block">{item.name}</span>
            {hasChildren && <ChevronRight className="w-4 h-4 text-muted-foreground" />}
          </div>
          {item.description && (
            <span className="text-xs text-muted-foreground block line-clamp-2">{item.description}</span>
          )}
        </div>
      </Link>

      {/* Flyout Level 3 */}
      {hasChildren && isFlyoutOpen && (
        <div className="absolute top-0 left-full pl-2 w-72 z-50">
          <div className="bg-background border border-border rounded-xl shadow-xl p-2 animate-in fade-in-0 zoom-in-95 duration-150">
            {item.children?.map((grandChild) => {
              const GrandChildIcon = grandChild.icon
              return (
                <Link
                  key={grandChild.href}
                  href={getHref(grandChild.href)}
                  className={`flex items-start gap-3 p-3 rounded-lg transition-colors ${pathname === grandChild.href ? "bg-primary/10" : "hover:bg-muted"
                    }`}
                >
                  {GrandChildIcon && (
                    <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <GrandChildIcon className="w-4 h-4 text-primary" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <span className="font-medium text-foreground block">{grandChild.name}</span>
                    {grandChild.description && (
                      <span className="text-xs text-muted-foreground block line-clamp-2">{grandChild.description}</span>
                    )}
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

function MobileNavItem({ item, pathname, onClose }: NavItemProps) {
  const [isOpen, setIsOpen] = useState(false)
  const locale = useLocale();
  const hasChildren = item.children && item.children.length > 0
  const isActive = pathname === item.href || pathname?.startsWith(item.href + "/")

  const getHref = (href: string) => {
    if (href.startsWith("http") || href.startsWith("#")) {
      return href;
    }
    if (href === "/") return `/${locale}`;
    return `/${locale}${href}`;
  };

  if (hasChildren) {
    return (
      <div>
        <div
          className={`w-full flex items-center justify-between px-4 py-3 rounded-lg text-sm font-medium transition-colors ${isActive
            ? "bg-primary/10 text-primary"
            : "text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
        >
          <Link href={getHref(item.href)} onClick={onClose} className="flex-1">
            {item.name}
          </Link>
          <button
            onClick={(e) => {
              e.preventDefault()
              setIsOpen(!isOpen)
            }}
            className="p-1"
          >
            <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
          </button>
        </div>

        {isOpen && (
          <div className="ml-4 mt-1 space-y-1 border-l-2 border-border pl-4">
            {item.children?.map((child) => (
              <MobileNavItem
                key={child.name}
                item={child}
                pathname={pathname}
                onClose={onClose}
              />
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <Link
      href={getHref(item.href)}
      className={`block px-4 py-3 rounded-lg text-sm font-medium transition-colors ${isActive
        ? "bg-primary/10 text-primary"
        : "text-muted-foreground hover:text-foreground hover:bg-muted"
        }`}
      onClick={onClose}
    >
      {item.name}
    </Link>
  )
}

// Theme Toggle Component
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
        <Sun className="w-4 h-4 transition-transform hover:rotate-45" />
      ) : (
        <Moon className="w-4 h-4 transition-transform hover:-rotate-12" />
      )}
      <span className="sr-only">Toggle theme</span>
    </Button>
  )
}

// Scroll Progress Bar
function ScrollProgress() {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const updateProgress = () => {
      const scrollTop = window.scrollY
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      const scrollPercent = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0
      setProgress(scrollPercent)
    }

    window.addEventListener("scroll", updateProgress)
    return () => window.removeEventListener("scroll", updateProgress)
  }, [])

  if (progress < 1) return null

  return (
    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-muted">
      <div
        className="h-full bg-primary transition-all duration-150"
        style={{ width: `${progress}%` }}
      />
    </div>
  )
}

export default function Header() {
  const t = useTranslations('Nav')
  const commonT = useTranslations('Common')
  const locale = useLocale();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const pathname = usePathname()

  const getHref = (href: string) => {
    if (href.startsWith("http") || href.startsWith("#")) {
      return href;
    }
    if (href === "/") return `/${locale}`;
    return `/${locale}${href}`;
  };

  // Navigation tree, filtered by the module registry. Items whose
  // module is disabled are dropped along with any now-empty parents.
  const projectChildren: NavItem[] = []
  if (isModuleEnabled("our-project")) {
    projectChildren.push({ name: t("aboutProject"), href: "/our-project", icon: Info, description: t("aboutProjectDesc") })
  }
  if (isModuleEnabled("events")) {
    projectChildren.push({
      name: t("news"),
      href: "/events",
      icon: Newspaper,
      description: t("newsDesc"),
      children: [
        { name: t("tpm"), href: "/events", icon: Users, description: t("tpmDesc") },
        { name: t("newsletter"), href: "/events#newsletters", icon: FileText, description: t("newsletterDesc") },
      ],
    })
  }
  if (isModuleEnabled("partners")) {
    projectChildren.push({ name: t("partners"), href: "/partners", icon: Handshake, description: t("partnersDesc") })
  }

  const navigation: NavItem[] = [{ name: t("home"), href: "/" }]
  if (projectChildren.length > 0) {
    navigation.push({
      name: t("project"),
      href: isAnyModuleEnabled("our-project") ? "/our-project" : projectChildren[0].href,
      children: projectChildren,
    })
  }
  if (isModuleEnabled("deliverables")) {
    navigation.push({
      name: t("results"),
      href: "/deliverables",
      icon: Trophy,
      children: [
        { name: t("outputOne"), href: "/deliverables#output-one", icon: GraduationCap, description: t("outputOneDesc") },
        { name: t("outputTwo"), href: "/deliverables#output-two", icon: Dice5, description: t("outputTwoDesc") },
        { name: t("outputThree"), href: "/deliverables#output-three", icon: BookOpen, description: t("outputThreeDesc") },
      ],
    })
  }
  if (isModuleEnabled("contact")) {
    navigation.push({ name: t("contact"), href: "/contact", icon: Mail })
  }

  // Handle scroll effect
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10)
    }
    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false)
  }, [pathname])

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled
        ? "bg-background/95 backdrop-blur-md border-b border-border shadow-sm"
        : "bg-background/80 backdrop-blur-md border-b border-transparent"
        }`}
    >
      {/* Scroll Progress Bar */}
      <ScrollProgress />
      <nav className="container mx-auto px-4 sm:px-6 lg:px-8">

        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href={getHref("/")} className="flex items-center gap-2 group min-w-0">
            <div className="w-10 h-10 rounded-lg bg-transparent flex items-center justify-center transition-transform group-hover:scale-105 shrink-0">
              <ProjectLogo />
            </div>
            <span className="font-bold text-xl text-foreground group-hover:text-primary transition-colors hidden md:block truncate">
              {commonT("title")}
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-0.5">
            {navigation.map((item) => (
              <DesktopNavItem key={item.name} item={item} pathname={pathname} />
            ))}
          </div>

          {/* Right Side Actions */}
          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            {/* Search Box - Desktop */}
            <div className="hidden lg:block w-44 xl:w-65">
              <SearchBox placeholder={commonT("searchPlaceholder")} />
            </div>

            {/* Language Selector - always visible */}
            <LanguageSwitcher />

            {/* Theme Toggle */}
            <ThemeToggle />

            {/* Mobile Menu Button */}
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden w-9 h-9"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? t("closeMenu") : t("openMenu")}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="lg:hidden py-4 border-t border-border animate-in slide-in-from-top-2 duration-200">
            {/* Search Box - Mobile */}
            <div className="mb-4">
              <SearchBox placeholder={commonT("searchPlaceholder")} />
            </div>

            <div className="flex flex-col gap-1">
              {navigation.map((item) => (
                <MobileNavItem
                  key={item.name}
                  item={item}
                  pathname={pathname}
                  onClose={() => setMobileMenuOpen(false)}
                />
              ))}
            </div>

            {/* Mobile Actions */}
            <div className="mt-4 pt-4 border-t border-border flex items-center justify-end">
              <Button asChild size="sm">
                <Link href={getHref("/contact")}>
                  {t("contact")}
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Link>
              </Button>
            </div>
          </div>
        )}
      </nav>
    </header >
  )
}
