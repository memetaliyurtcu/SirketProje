"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import {
  Search,
  Command,
  FileText,
  Calendar,
  BookOpen,
  Users,
  Download,
  MessageSquare,
  Settings,
  LayoutDashboard,
  Clock,
  X,
  ArrowRight,
  Loader2,
  Handshake,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { collection, query as firestoreQuery, limit, getDocs, orderBy } from "firebase/firestore"
import { db } from "@/lib/client"

// Firestore data types for search
interface FirestoreDoc {
  name?: string
  title?: string
  description?: string
  status?: string
  authors?: string[]
  location?: string
  date?: unknown
}

interface SearchResult {
  id: string
  title: string
  type: "page" | "partner" | "event" | "publication" | "download" | "activity" | "message"
  href: string
  description?: string
  status?: string
}

// Category icons and colors
const categoryConfig: Record<string, { icon: React.ReactNode; color: string; label: string }> = {
  page: { icon: <FileText className="w-4 h-4" />, color: "bg-blue-500/10 text-blue-500", label: "Pages" },
  partner: { icon: <Handshake className="w-4 h-4" />, color: "bg-green-500/10 text-green-500", label: "Partners" },
  event: { icon: <Calendar className="w-4 h-4" />, color: "bg-purple-500/10 text-purple-500", label: "Events" },
  publication: { icon: <BookOpen className="w-4 h-4" />, color: "bg-amber-500/10 text-amber-500", label: "Publications" },
  download: { icon: <Download className="w-4 h-4" />, color: "bg-cyan-500/10 text-cyan-500", label: "Downloads" },
  activity: { icon: <Calendar className="w-4 h-4" />, color: "bg-rose-500/10 text-rose-500", label: "Activities" },
  message: { icon: <MessageSquare className="w-4 h-4" />, color: "bg-indigo-500/10 text-indigo-500", label: "Messages" },
}

// Quick navigation links
const quickLinks = [
  { label: "Dashboard", href: "/admin", icon: <LayoutDashboard className="w-4 h-4" /> },
  { label: "Project Activity", href: "/admin/project-activity", icon: <FileText className="w-4 h-4" /> },
  { label: "Partners", href: "/admin/partners", icon: <Handshake className="w-4 h-4" /> },
  { label: "Events", href: "/admin/events", icon: <Calendar className="w-4 h-4" /> },
  { label: "Publications", href: "/admin/publications", icon: <BookOpen className="w-4 h-4" /> },
  { label: "Downloads", href: "/admin/downloads", icon: <Download className="w-4 h-4" /> },
  { label: "Activities", href: "/admin/project-activity", icon: <Calendar className="w-4 h-4" /> },
  { label: "Messages", href: "/admin/messages", icon: <MessageSquare className="w-4 h-4" /> },
  { label: "Users", href: "/admin/users", icon: <Users className="w-4 h-4" /> },
  { label: "Settings", href: "/admin/settings", icon: <Settings className="w-4 h-4" /> },
]

export default function AdminSearch() {
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [recentSearches, setRecentSearches] = useState<string[]>([])
  const inputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()

  // Load recent searches from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("admin-recent-searches")
    if (saved) {
      try {
        setRecentSearches(JSON.parse(saved).slice(0, 5))
      } catch {
        // ignore
      }
    }
  }, [])

  // Save recent search
  const saveRecentSearch = (term: string) => {
    if (!term.trim()) return
    const updated = [term, ...recentSearches.filter((s) => s !== term)].slice(0, 5)
    setRecentSearches(updated)
    localStorage.setItem("admin-recent-searches", JSON.stringify(updated))
  }

  // Global keyboard shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault()
        setIsOpen(true)
      }
      if (e.key === "Escape") {
        setIsOpen(false)
      }
    }
    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [])

  // Focus input when modal opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isOpen])

  // Search content
  const searchContent = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults([])
      return
    }

    setLoading(true)
    const searchResults: SearchResult[] = []

    try {
      // Search partners
      const partnersSnap = await getDocs(firestoreQuery(collection(db, "partners"), limit(5)))
      partnersSnap.docs.forEach((doc) => {
        const data = doc.data() as FirestoreDoc
        if (data.name?.toLowerCase().includes(searchQuery.toLowerCase())) {
          searchResults.push({
            id: doc.id,
            title: data.name,
            type: "partner",
            href: `/admin/partners/${doc.id}`,
            description: data.description?.substring(0, 80),
            status: data.status,
          })
        }
      })

      // Search events
      const eventsSnap = await getDocs(firestoreQuery(collection(db, "events"), orderBy("date", "desc"), limit(10)))
      eventsSnap.docs.forEach((doc) => {
        const data = doc.data() as FirestoreDoc
        if (data.title?.toLowerCase().includes(searchQuery.toLowerCase())) {
          searchResults.push({
            id: doc.id,
            title: data.title,
            type: "event",
            href: `/admin/events/${doc.id}`,
            description: data.description?.substring(0, 80),
            status: data.status,
          })
        }
      })

      // Search publications
      const pubsSnap = await getDocs(firestoreQuery(collection(db, "publications"), limit(10)))
      pubsSnap.docs.forEach((doc) => {
        const data = doc.data() as FirestoreDoc
        if (data.title?.toLowerCase().includes(searchQuery.toLowerCase())) {
          searchResults.push({
            id: doc.id,
            title: data.title,
            type: "publication",
            href: `/admin/publications/${doc.id}`,
            description: data.authors?.join(", "),
            status: data.status,
          })
        }
      })

      // Search downloads
      const downloadsSnap = await getDocs(firestoreQuery(collection(db, "downloads"), limit(10)))
      downloadsSnap.docs.forEach((doc) => {
        const data = doc.data() as FirestoreDoc
        if (data.title?.toLowerCase().includes(searchQuery.toLowerCase())) {
          searchResults.push({
            id: doc.id,
            title: data.title,
            type: "download",
            href: `/admin/downloads/${doc.id}`,
            description: data.description?.substring(0, 80),
            status: data.status,
          })
        }
      })

      // Search project activities
      const activitiesSnap = await getDocs(firestoreQuery(collection(db, "projectActivities"), limit(10)))
      activitiesSnap.docs.forEach((doc) => {
        const data = doc.data() as FirestoreDoc
        if (data.title?.toLowerCase().includes(searchQuery.toLowerCase())) {
          searchResults.push({
            id: doc.id,
            title: data.title,
            type: "activity",
            href: `/admin/project-activity/${doc.id}`,
            description: data.location,
            status: data.status,
          })
        }
      })

      setResults(searchResults.slice(0, 10))
    } catch (error) {
      console.error("Search error:", error)
    } finally {
      setLoading(false)
    }
  }, [])

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (query) {
        searchContent(query)
      } else {
        setResults([])
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [query, searchContent])

  // Filter quick links
  const filteredQuickLinks = query
    ? quickLinks.filter((link) => link.label.toLowerCase().includes(query.toLowerCase()))
    : []

  // Combined results for keyboard navigation
  const allItems = [
    ...filteredQuickLinks.map((link) => ({ ...link, type: "nav" as const })),
    ...results.map((result) => ({ ...result, type: "result" as const })),
  ]

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setSelectedIndex((prev) => Math.min(prev + 1, allItems.length - 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setSelectedIndex((prev) => Math.max(prev - 1, 0))
    } else if (e.key === "Enter") {
      e.preventDefault()
      const selected = allItems[selectedIndex]
      if (selected) {
        saveRecentSearch(query)
        router.push(selected.href)
        setIsOpen(false)
        setQuery("")
      }
    }
  }

  // Reset selection when results change
  useEffect(() => {
    setSelectedIndex(0)
  }, [allItems.length])

  const handleClose = () => {
    setIsOpen(false)
    setQuery("")
    setResults([])
  }

  const handleSelectResult = (href: string) => {
    saveRecentSearch(query)
    router.push(href)
    handleClose()
  }

  return (
    <>
      <Button
        variant="outline"
        className="hidden sm:flex w-48 lg:w-64 justify-between text-muted-foreground"
        onClick={() => setIsOpen(true)}
      >
        <div className="flex items-center gap-2">
          <Search className="w-4 h-4" />
          <span className="text-sm">Search...</span>
        </div>
        <kbd className="hidden lg:inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] text-muted-foreground">
          <Command className="w-3 h-3" />K
        </kbd>
      </Button>

      {/* Search Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm" onClick={handleClose}>
          <div
            className="fixed left-1/2 top-1/4 -translate-x-1/2 w-full max-w-2xl bg-background border border-border rounded-xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Search Input */}
            <div className="flex items-center gap-3 px-4 border-b border-border">
              <Search className="w-5 h-5 text-muted-foreground shrink-0" />
              <Input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Search pages, content, partners..."
                className="border-0 focus-visible:ring-0 text-base py-4"
              />
              {query && (
                <Button variant="ghost" size="icon" className="shrink-0" onClick={() => setQuery("")}>
                  <X className="w-4 h-4" />
                </Button>
              )}
              {loading && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground shrink-0" />}
            </div>

            {/* Results */}
            <div className="max-h-96 overflow-auto">
              {/* No query - show recent searches and quick links */}
              {!query && (
                <>
                  {recentSearches.length > 0 && (
                    <div className="p-2">
                      <div className="px-3 py-2 text-xs font-medium text-muted-foreground flex items-center gap-2">
                        <Clock className="w-3 h-3" />
                        Recent Searches
                      </div>
                      {recentSearches.map((term, i) => (
                        <button
                          key={i}
                          className="w-full flex items-center gap-3 px-3 py-2 hover:bg-muted rounded-lg transition-colors text-left"
                          onClick={() => setQuery(term)}
                        >
                          <Search className="w-4 h-4 text-muted-foreground" />
                          <span>{term}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="p-2 border-t border-border">
                    <div className="px-3 py-2 text-xs font-medium text-muted-foreground">Quick Navigation</div>
                    <div className="grid grid-cols-2 gap-1">
                      {quickLinks.slice(0, 8).map((link) => (
                        <Link
                          key={link.href}
                          href={link.href}
                          className="flex items-center gap-3 px-3 py-2 hover:bg-muted rounded-lg transition-colors"
                          onClick={handleClose}
                        >
                          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                            {link.icon}
                          </div>
                          <span className="font-medium">{link.label}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* Search Results */}
              {query && (
                <>
                  {/* Navigation matches */}
                  {filteredQuickLinks.length > 0 && (
                    <div className="p-2">
                      <div className="px-3 py-2 text-xs font-medium text-muted-foreground">Pages</div>
                      {filteredQuickLinks.map((link, i) => (
                        <button
                          key={link.href}
                          className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg transition-colors text-left ${selectedIndex === i ? "bg-primary/10" : "hover:bg-muted"
                            }`}
                          onClick={() => handleSelectResult(link.href)}
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                              {link.icon}
                            </div>
                            <span className="font-medium">{link.label}</span>
                          </div>
                          <ArrowRight className="w-4 h-4 text-muted-foreground" />
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Content results */}
                  {results.length > 0 && (
                    <div className="p-2 border-t border-border">
                      <div className="px-3 py-2 text-xs font-medium text-muted-foreground">Content</div>
                      {results.map((result, i) => {
                        const config = categoryConfig[result.type]
                        const itemIndex = filteredQuickLinks.length + i
                        return (
                          <button
                            key={result.id}
                            className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg transition-colors text-left ${selectedIndex === itemIndex ? "bg-primary/10" : "hover:bg-muted"
                              }`}
                            onClick={() => handleSelectResult(result.href)}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${config.color}`}>
                                {config.icon}
                              </div>
                              <div className="min-w-0">
                                <div className="font-medium truncate">{result.title}</div>
                                {result.description && (
                                  <div className="text-xs text-muted-foreground truncate">{result.description}</div>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {result.status && (
                                <Badge variant={result.status === "published" ? "default" : "secondary"} className="text-[10px]">
                                  {result.status}
                                </Badge>
                              )}
                              <ArrowRight className="w-4 h-4 text-muted-foreground" />
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  )}

                  {/* No results */}
                  {!loading && query && filteredQuickLinks.length === 0 && results.length === 0 && (
                    <div className="px-4 py-12 text-center text-muted-foreground">
                      <Search className="w-12 h-12 mx-auto mb-4 opacity-20" />
                      <p>No results found for &quot;{query}&quot;</p>
                      <p className="text-sm mt-1">Try searching for a different term</p>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-2 border-t border-border bg-muted/50 text-xs text-muted-foreground flex items-center justify-between">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded border bg-background">↑</kbd>
                  <kbd className="px-1.5 py-0.5 rounded border bg-background">↓</kbd>
                  Navigate
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded border bg-background">↵</kbd>
                  Select
                </span>
              </div>
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 rounded border bg-background">Esc</kbd>
                Close
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
