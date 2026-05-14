"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { useRouter, usePathname } from "next/navigation"
import { Search, X, FileText, Download, Users, Calendar, Loader2, Clock, Globe, Sparkles } from "lucide-react"
import { useTranslations } from "next-intl"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import type { SearchResult } from "@/lib/types"

const typeIcons = {
  "project-activity": Calendar,
  publication: FileText,
  download: Download,
  partner: Users,
  event: Calendar,
  page: Globe,
}

const typeLabelsMap: Record<string, string> = {
  "project-activity": "Activity",
  publication: "Publication",
  download: "Download",
  partner: "Partner",
  event: "Event",
  page: "Page",
}

const typeColors = {
  "project-activity": "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  publication: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  download: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  partner: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
  event: "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400",
  page: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400",
}

interface SearchBoxProps {
  className?: string
  placeholder?: string
}

const RECENT_SEARCHES_KEY = "cms-recent-searches"
const MAX_RECENT = 5

export default function SearchBox({ className = "", placeholder }: SearchBoxProps) {
  const t = useTranslations('SearchBox')
  const router = useRouter()
  const pathname = usePathname()
  
  // Extract locale from pathname (e.g., /en/... -> en)
  const locale = pathname.split('/')[1] || 'en'
  
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<SearchResult[]>([])
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(-1)
  const [activeFilter, setActiveFilter] = useState<string | null>(null)
  const [recentSearches, setRecentSearches] = useState<string[]>([])
  const [isMac, setIsMac] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Detect macOS
  useEffect(() => {
    setIsMac(navigator.platform.toUpperCase().indexOf('MAC') >= 0)
  }, [])

  // Load recent searches from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(RECENT_SEARCHES_KEY)
    if (saved) {
      try {
        setRecentSearches(JSON.parse(saved))
      } catch {
        // ignore
      }
    }
  }, [])

  // Save recent search
  const saveRecentSearch = (term: string) => {
    const updated = [term, ...recentSearches.filter((s) => s !== term)].slice(0, MAX_RECENT)
    setRecentSearches(updated)
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated))
  }

  // Global keyboard shortcut (Cmd/Ctrl + K)
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault()
        inputRef.current?.focus()
        setIsOpen(true)
      }
    }

    document.addEventListener("keydown", handleGlobalKeyDown)
    return () => document.removeEventListener("keydown", handleGlobalKeyDown)
  }, [])

  const search = useCallback(async (searchQuery: string, typeFilter?: string | null) => {
    if (searchQuery.length < 2) {
      setResults([])
      setCounts({})
      return
    }

    setIsLoading(true)
    try {
      const params = new URLSearchParams({ q: searchQuery })
      if (typeFilter) params.append("type", typeFilter)

      const response = await fetch(`/api/search?${params}`)
      const data = await response.json()
      if (data.success) {
        setResults(data.data || [])
        setCounts(data.counts || {})
      }
    } catch (error) {
      console.error("Search error:", error)
      setResults([])
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      search(query, activeFilter)
    }, 300)

    return () => clearTimeout(timer)
  }, [query, activeFilter, search])

  // Close on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setSelectedIndex((prev) => (prev < results.length - 1 ? prev + 1 : prev))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : -1))
    } else if (e.key === "Enter" && selectedIndex >= 0) {
      e.preventDefault()
      navigateToResult(results[selectedIndex])
    } else if (e.key === "Escape") {
      setIsOpen(false)
      inputRef.current?.blur()
    }
  }

  const navigateToResult = (result: SearchResult) => {
    saveRecentSearch(query)
    setIsOpen(false)
    setQuery("")
    // Prefix URL with locale
    const localizedUrl = result.url.startsWith('/') ? `/${locale}${result.url}` : result.url
    router.push(localizedUrl)
  }

  const clearSearch = () => {
    setQuery("")
    setResults([])
    setCounts({})
    setActiveFilter(null)
    inputRef.current?.focus()
  }

  const handleRecentSearch = (term: string) => {
    setQuery(term)
    setIsOpen(true)
  }

  // Render highlighted text (bold matched portions)
  const renderHighlightedText = (text: string) => {
    const parts = text.split(/\*\*(.*?)\*\*/g)
    return parts.map((part, i) =>
      i % 2 === 1 ? (
        <span key={i} className="bg-primary/20 text-primary font-medium px-0.5 rounded">
          {part}
        </span>
      ) : (
        part
      )
    )
  }

  // Get total count
  const totalCount = Object.values(counts).reduce((a, b) => a + b, 0)

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          ref={inputRef}
          type="text"
          placeholder={placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setIsOpen(true)
            setSelectedIndex(-1)
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          className="pl-10 pr-20 bg-background/50 border-border/50 focus:border-primary"
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {query && (
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={clearSearch}
            >
              <X className="w-3 h-3" />
            </Button>
          )}
          <kbd className="hidden xl:inline-flex opacity-40 h-5 select-none items-center gap-0.5 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
            {isMac ? <><span className="text-xs">⌘</span>K</> : <><span className="text-xs">Ctrl+</span>K</>}
          </kbd>
        </div>
      </div>

      {/* Results dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-background border border-border rounded-lg shadow-xl z-50 max-h-[500px] overflow-hidden">
          {/* Type filter tabs */}
          {query.length >= 2 && totalCount > 0 && (
            <div className="flex items-center gap-1 p-2 border-b border-border overflow-x-auto">
              <Button
                variant={activeFilter === null ? "secondary" : "ghost"}
                size="sm"
                className="h-7 text-xs shrink-0"
                onClick={() => setActiveFilter(null)}
              >
                All ({totalCount})
              </Button>
              {Object.entries(counts).map(([type, count]) =>
                count > 0 && (
                  <Button
                    key={type}
                    variant={activeFilter === type ? "secondary" : "ghost"}
                    size="sm"
                    className="h-7 text-xs shrink-0"
                    onClick={() => setActiveFilter(type)}
                  >
                    {typeLabelsMap[type as keyof typeof typeLabelsMap]} ({count})
                  </Button>
                )
              )}
            </div>
          )}

          <div className="max-h-[400px] overflow-auto">
            {/* Recent searches (when no query) */}
            {!query && recentSearches.length > 0 && (
              <div className="p-3">
                <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                  <Clock className="w-3 h-3" />
                  {t('recentSearches')}
                </div>
                <div className="flex flex-wrap gap-2">
                  {recentSearches.map((term, i) => (
                    <button
                      key={i}
                      className="px-2 py-1 text-sm bg-muted hover:bg-muted/80 rounded-md transition-colors"
                      onClick={() => handleRecentSearch(term)}
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Loading state */}
            {isLoading && query.length >= 2 && (
              <div className="flex items-center justify-center p-4">
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
                <span className="ml-2 text-muted-foreground">{t('searching')}</span>
              </div>
            )}

            {/* Results */}
            {!isLoading && query.length >= 2 && results.length > 0 && (
              <ul className="py-2">
                {results.map((result, index) => {
                  const Icon = typeIcons[result.type]
                  const colorClass = typeColors[result.type]
                  return (
                    <li key={result.id}>
                      <button
                        className={`w-full px-4 py-3 flex items-start gap-3 hover:bg-muted/50 transition-colors text-left ${index === selectedIndex ? "bg-muted/50" : ""
                          }`}
                        onClick={() => navigateToResult(result)}
                        onMouseEnter={() => setSelectedIndex(index)}
                      >
                        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-foreground">{result.title}</span>
                            <Badge variant="secondary" className={`text-[10px] px-1.5 py-0 ${colorClass}`}>
                              {typeLabelsMap[result.type]}
                            </Badge>
                            {result.score && result.score >= 10 && (
                              <Sparkles className="w-3 h-3 text-yellow-500" />
                            )}
                          </div>
                          {result.description && (
                            <p className="text-sm text-muted-foreground mt-0.5 line-clamp-1">
                              {renderHighlightedText(result.description)}
                            </p>
                          )}
                        </div>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}

            {/* No results */}
            {!isLoading && query.length >= 2 && results.length === 0 && (
              <div className="p-6 text-center">
                <Search className="w-8 h-8 text-muted-foreground/50 mx-auto mb-2" />
                <p className="text-muted-foreground">{t('noResults')} &quot;{query}&quot;</p>
                <p className="text-sm text-muted-foreground/70 mt-1">
                  {t('noResultsHint')}
                </p>
              </div>
            )}
          </div>

          {/* Footer */}
          {query.length >= 2 && (
            <div className="flex items-center justify-between px-3 py-2 border-t border-border bg-muted/30 text-xs text-muted-foreground">
              <span>
                {results.length} {results.length !== 1 ? t('results') : t('result')}
              </span>
              <div className="flex items-center gap-2">
                <span>{t('navigate')}</span>
                <span>{t('select')}</span>
                <span>{t('close')}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
