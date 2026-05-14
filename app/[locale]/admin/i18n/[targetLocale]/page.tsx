"use client"

import { useState, useEffect, useCallback, useMemo, use } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import {
    ArrowLeft,
    Search,
    Save,
    RefreshCw,
    CheckCircle2,
    AlertCircle,
    Clock,
    Copy,
    Filter,
    Loader2,
    ChevronDown,
    ChevronRight,
    Undo2,
    BarChart3,
    Keyboard,
    Eye,
    EyeOff,
    Zap
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuCheckboxItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useAuth } from "@/components/auth-provider"
import { ContentViewTracker } from "@/components/content-view-tracker"

interface TranslationKey {
    key: string
    namespace: string
    enValue: unknown
    targetValue: unknown
    status: "translated" | "empty" | "missing" | "extra" | "type_mismatch"
}

interface PageProps {
    params: Promise<{ targetLocale: string }>
}

const LOCALE_NAMES: Record<string, string> = {
    de: "German (Deutsch)",
    tr: "Turkish (Türkçe)",
    it: "Italian (Italiano)",
}

const LOCALE_FLAGS: Record<string, string> = {
    de: "🇩🇪",
    tr: "🇹🇷",
    it: "🇮🇹",
}

const STATUS_CONFIG = {
    translated: { label: "Translated", icon: CheckCircle2, color: "text-green-500", bg: "bg-green-100 dark:bg-green-900/30" },
    empty: { label: "Empty", icon: Clock, color: "text-yellow-500", bg: "bg-yellow-100 dark:bg-yellow-900/30" },
    missing: { label: "Missing", icon: AlertCircle, color: "text-red-500", bg: "bg-red-100 dark:bg-red-900/30" },
    extra: { label: "Extra", icon: AlertCircle, color: "text-purple-500", bg: "bg-purple-100 dark:bg-purple-900/30" },
    type_mismatch: { label: "Type Mismatch", icon: AlertCircle, color: "text-orange-500", bg: "bg-orange-100 dark:bg-orange-900/30" },
    missing_content: { label: "Missing Content", icon: AlertCircle, color: "text-red-600", bg: "bg-red-100 dark:bg-red-900/30" },
}

export default function LocaleEditorPage({ params }: PageProps) {
    const { targetLocale } = use(params)
    const [keys, setKeys] = useState<TranslationKey[]>([])
    const [editedValues, setEditedValues] = useState<Record<string, string>>({})
    const [originalValues, setOriginalValues] = useState<Record<string, string>>({})
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [syncing, setSyncing] = useState(false)
    const [search, setSearch] = useState("")
    const [statusFilter, setStatusFilter] = useState<Set<string>>(new Set())
    const [expandedNamespaces, setExpandedNamespaces] = useState<Set<string>>(new Set())
    const [showSideBySide, setShowSideBySide] = useState(true)
    const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set())
    const [showKeyboardHints, setShowKeyboardHints] = useState(false)
    const [changeHistory, setChangeHistory] = useState<Array<{ key: string; before: string; after: string; timestamp: number }>>([])
    const router = useRouter()
    const { isAdmin } = useAuth()
    const t = useTranslations("Admin")

    const fetchData = useCallback(async () => {
        try {
            // Get comparison data
            const res = await fetch(`/api/admin/i18n/${targetLocale}`)
            if (!res.ok) throw new Error("Failed to fetch")
            const data = await res.json()
            setKeys(data.keys || [])

            // Initialize edited values from current target values
            const initial: Record<string, string> = {}
            for (const k of data.keys || []) {
                if (k.targetValue !== null && typeof k.targetValue === "string") {
                    initial[k.key] = k.targetValue
                }
            }
            setEditedValues(initial)
            setOriginalValues(initial)

            // Expand all namespaces by default
            const namespaces = new Set<string>((data.keys || []).map((k: TranslationKey) => k.namespace))
            setExpandedNamespaces(namespaces)
            setChangeHistory([])
        } catch (error) {
            console.error("Failed to fetch translations:", error)
        } finally {
            setLoading(false)
        }
    }, [targetLocale])

    useEffect(() => {
        fetchData()
    }, [fetchData])

    const handleSync = async () => {
        if (!isAdmin || syncing) return
        setSyncing(true)
        try {
            const res = await fetch("/api/admin/i18n/sync", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ locale: targetLocale })
            })
            if (res.ok) {
                await fetchData()
            }
        } catch (error) {
            console.error("Sync failed:", error)
        } finally {
            setSyncing(false)
        }
    }

    const handleSave = async () => {
        if (saving) return
        
        // Require admin access to edit English
        if (targetLocale === "en" && !isAdmin) {
            alert("Admin access required to edit English translations")
            return
        }
        
        // Require admin access for any saves
        if (!isAdmin) {
            alert("Admin access required to save translations")
            return
        }
        
        setSaving(true)
        try {
            // Build nested messages object from edited values
            const messages: Record<string, unknown> = {}

            for (const [key, value] of Object.entries(editedValues)) {
                const parts = key.split(".")
                let current = messages

                for (let i = 0; i < parts.length - 1; i++) {
                    if (!current[parts[i]]) {
                        current[parts[i]] = {}
                    }
                    current = current[parts[i]] as Record<string, unknown>
                }

                current[parts[parts.length - 1]] = value
            }

            const res = await fetch("/api/admin/i18n/save", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    locale: targetLocale,
                    messages,
                    commitMessage: `Updated ${targetLocale} translations`
                })
            })

            if (res.ok) {
                await fetchData()
            } else {
                const data = await res.json()
                alert(data.error || "Failed to save")
            }
        } catch (error) {
            console.error("Save failed:", error)
        } finally {
            setSaving(false)
        }
    }

    const handleValueChange = (key: string, value: string) => {
        const oldValue = editedValues[key] || ""
        if (oldValue !== value) {
            setChangeHistory(prev => [...prev, {
                key,
                before: oldValue,
                after: value,
                timestamp: Date.now()
            }])
        }
        setEditedValues(prev => ({ ...prev, [key]: value }))
    }

    const copyEnValue = (key: string, enValue: unknown) => {
        if (typeof enValue === "string") {
            handleValueChange(key, enValue)
        }
    }

    const toggleKeySelection = (key: string) => {
        setSelectedKeys(prev => {
            const next = new Set(prev)
            if (next.has(key)) {
                next.delete(key)
            } else {
                next.add(key)
            }
            return next
        })
    }

    const undoLastChange = () => {
        if (changeHistory.length === 0) return
        const lastChange = changeHistory[changeHistory.length - 1]
        setEditedValues(prev => ({ ...prev, [lastChange.key]: lastChange.before }))
        setChangeHistory(prev => prev.slice(0, -1))
    }

    const toggleNamespace = (ns: string) => {
        setExpandedNamespaces(prev => {
            const next = new Set(prev)
            if (next.has(ns)) {
                next.delete(ns)
            } else {
                next.add(ns)
            }
            return next
        })
    }

    const toggleStatusFilter = (status: string) => {
        setStatusFilter(prev => {
            const next = new Set(prev)
            if (next.has(status)) {
                next.delete(status)
            } else {
                next.add(status)
            }
            return next
        })
    }

    const isMissingTranslation = (value: string): boolean => {
        return value.includes("[MISSING]")
    }

    // Filter and group keys
    const filteredKeys = useMemo(() => {
        return keys.filter(k => {
            // Search filter
            if (search) {
                const searchLower = search.toLowerCase()
                const matchesKey = k.key.toLowerCase().includes(searchLower)
                const matchesEn = typeof k.enValue === "string" && k.enValue.toLowerCase().includes(searchLower)
                const matchesTarget = typeof k.targetValue === "string" && k.targetValue.toLowerCase().includes(searchLower)
                if (!matchesKey && !matchesEn && !matchesTarget) return false
            }

            // Status filter
            if (statusFilter.size > 0) {
                const currentValue = editedValues[k.key] || (typeof k.targetValue === "string" ? k.targetValue : "")
                const hasMissingContent = isMissingTranslation(currentValue)
                
                // Check if any relevant filter matches
                let matches = false
                if (statusFilter.has(k.status)) matches = true
                if (statusFilter.has("missing_content") && hasMissingContent) matches = true
                
                if (!matches) return false
            }

            return true
        })
    }, [keys, search, statusFilter, editedValues])

    const groupedKeys = useMemo(() => {
        const groups: Record<string, TranslationKey[]> = {}
        for (const k of filteredKeys) {
            if (!groups[k.namespace]) {
                groups[k.namespace] = []
            }
            groups[k.namespace].push(k)
        }
        return groups
    }, [filteredKeys])

    const stats = useMemo(() => {
        const counts = { translated: 0, empty: 0, missing: 0, extra: 0, type_mismatch: 0 }
        for (const k of keys) {
            counts[k.status]++
        }
        return counts
    }, [keys])

    const hasChanges = useMemo(() => {
        for (const k of keys) {
            const currentValue = typeof k.targetValue === "string" ? k.targetValue : ""
            const editedValue = editedValues[k.key] || ""
            if (currentValue !== editedValue) return true
        }
        return false
    }, [keys, editedValues])

    const completionPercent = useMemo(() => {
        if (keys.length === 0) return 100
        const translated = keys.filter(k => {
            const edited = editedValues[k.key]
            const original = typeof k.targetValue === "string" ? k.targetValue : ""
            // Count as translated if either has value
            return (edited && edited.trim().length > 0) || (original && original.trim().length > 0)
        }).length
        return Math.round((translated / keys.length) * 100)
    }, [keys, editedValues])

    const changedCount = useMemo(() => {
        return keys.filter(k => {
            const orig = originalValues[k.key] || ""
            const edited = editedValues[k.key] || ""
            return orig !== edited
        }).length
    }, [keys, originalValues, editedValues])

    const missingContentCount = useMemo(() => {
        return keys.filter(k => {
            const edited = editedValues[k.key] || ""
            const original = typeof k.targetValue === "string" ? k.targetValue : ""
            const currentValue = edited || original
            return isMissingTranslation(currentValue)
        }).length
    }, [keys, editedValues])

    const completionPercentStrict = useMemo(() => {
        if (keys.length === 0) return 100
        const translated = keys.filter(k => {
            const edited = editedValues[k.key]
            const original = typeof k.targetValue === "string" ? k.targetValue : ""
            const currentValue = (edited && edited.trim().length > 0) ? edited : original
            // Count as complete only if it has value AND doesn't contain [MISSING]
            return currentValue && currentValue.trim().length > 0 && !isMissingTranslation(currentValue)
        }).length
        return Math.round((translated / keys.length) * 100)
    }, [keys, editedValues])

    // Keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "s") {
                e.preventDefault()
                if (hasChanges && !saving) handleSave()
            }
        }
        window.addEventListener("keydown", handleKeyDown)
        return () => window.removeEventListener("keydown", handleKeyDown)
    }, [hasChanges, saving, handleSave])

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <ContentViewTracker contentId={`admin-i18n-${targetLocale}`} contentType="admin_page" />

            {/* English Warning Alert */}
            {targetLocale === "en" && (
                <Card className={`border-orange-200/50 ${isAdmin ? "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-900/50" : "bg-orange-50 dark:bg-orange-900/20"}`}>
                    <CardContent className="pt-6">
                        <div className="flex items-start gap-3">
                            <AlertCircle className={`w-5 h-5 ${isAdmin ? "text-blue-600" : "text-orange-600"} mt-0.5 flex-shrink-0`} />
                            <div>
                                <h3 className={`font-semibold ${isAdmin ? "text-blue-900 dark:text-blue-100" : "text-orange-900 dark:text-orange-100"} mb-1`}>
                                    {isAdmin ? "English source language" : "English translations are read-only"}
                                </h3>
                                <p className={`text-sm ${isAdmin ? "text-blue-800 dark:text-blue-200" : "text-orange-800 dark:text-orange-200"}`}>
                                    {isAdmin 
                                        ? "You can edit English translations here as an admin. Alternatively, edit messages/en.json directly and run the import script."
                                        : "English is the source language. Only admins can edit. Ask an admin to update or edit messages/en.json directly and run the import script."
                                    }
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Header with Progress */}
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" size="icon" asChild>
                            <Link href="/admin/i18n">
                                <ArrowLeft className="w-5 h-5" />
                            </Link>
                        </Button>
                        <div>
                            <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
                                <span className="text-2xl">{LOCALE_FLAGS[targetLocale]}</span>
                                {LOCALE_NAMES[targetLocale] || targetLocale}
                            </h1>
                            <p className="text-muted-foreground text-sm">
                                {filteredKeys.length} of {keys.length} keys shown • {changedCount} changes • {missingContentCount} waiting
                            </p>
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            size="icon"
                            onClick={() => setShowKeyboardHints(!showKeyboardHints)}
                            title="Keyboard shortcuts"
                        >
                            <Keyboard className="w-4 h-4" />
                        </Button>
                        <Button
                            variant="outline"
                            size="icon"
                            onClick={() => setShowSideBySide(!showSideBySide)}
                            title="Toggle side-by-side view"
                        >
                            {showSideBySide ? (
                                <Eye className="w-4 h-4" />
                            ) : (
                                <EyeOff className="w-4 h-4" />
                            )}
                        </Button>
                        <Button
                            variant="outline"
                            size="icon"
                            onClick={undoLastChange}
                            disabled={changeHistory.length === 0}
                            title="Undo last change"
                        >
                            <Undo2 className="w-4 h-4" />
                        </Button>
                        {isAdmin && stats.missing > 0 && (
                            <Button
                                variant="outline"
                                onClick={handleSync}
                                disabled={syncing}
                            >
                                {syncing ? (
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                ) : (
                                    <RefreshCw className="w-4 h-4 mr-2" />
                                )}
                                Sync Missing ({stats.missing})
                            </Button>
                        )}
                        <Button
                            onClick={handleSave}
                            disabled={saving || !hasChanges || !isAdmin || (targetLocale === "en" && !isAdmin)}
                            title={!isAdmin ? "Admin access required" : ""}
                        >
                            {saving ? (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            ) : (
                                <Save className="w-4 h-4 mr-2" />
                            )}
                            Save Changes
                        </Button>
                    </div>
                </div>

                {/* Progress Bar */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Translation Progress</span>
                        <span className="text-sm font-bold text-primary">{completionPercentStrict}%</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                        <div
                            className="bg-primary h-full transition-all duration-300"
                            style={{ width: `${completionPercentStrict}%` }}
                        />
                    </div>
                </div>

                {/* Keyboard Hints */}
                {showKeyboardHints && (
                    <Card className="bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-900/50">
                        <CardContent className="pt-4">
                            <div className="text-sm space-y-2">
                                <p className="font-semibold text-blue-900 dark:text-blue-100">Keyboard Shortcuts:</p>
                                <div className="grid grid-cols-2 gap-2">
                                    <div><kbd className="px-2 py-1 bg-white dark:bg-gray-800 rounded border">Ctrl+S</kbd> Save changes</div>
                                    <div><kbd className="px-2 py-1 bg-white dark:bg-gray-800 rounded border">Ctrl+Z</kbd> Undo</div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>

            {/* Stats Bar */}
            <div className="flex gap-4 flex-wrap">
                {Object.entries(STATUS_CONFIG).map(([status, config]) => {
                    let count = 0
                    if (status === "missing_content") {
                        count = missingContentCount
                    } else {
                        count = stats[status as keyof typeof stats]
                    }
                    if (count === 0) return null
                    const Icon = config.icon
                    return (
                        <Badge
                            key={status}
                            variant="outline"
                            className={`${config.bg} cursor-pointer ${statusFilter.has(status) ? "ring-2 ring-primary" : ""}`}
                            onClick={() => toggleStatusFilter(status)}
                        >
                            <Icon className={`w-3 h-3 mr-1 ${config.color}`} />
                            {count} {config.label}
                        </Badge>
                    )
                })}
            </div>

            {/* Search & Filter */}
            <div className="flex gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                        placeholder="Search keys, English or translated values..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-10"
                    />
                </div>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="outline">
                            <Filter className="w-4 h-4 mr-2" />
                            Filter
                            {statusFilter.size > 0 && (
                                <Badge className="ml-2" variant="secondary">{statusFilter.size}</Badge>
                            )}
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        {Object.entries(STATUS_CONFIG).map(([status, config]) => (
                            <DropdownMenuCheckboxItem
                                key={status}
                                checked={statusFilter.has(status)}
                                onCheckedChange={() => toggleStatusFilter(status)}
                            >
                                <config.icon className={`w-4 h-4 mr-2 ${config.color}`} />
                                {config.label}
                            </DropdownMenuCheckboxItem>
                        ))}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>

            {/* Keys by Namespace */}
            <div className="space-y-4">
                {Object.entries(groupedKeys).sort().map(([namespace, nsKeys]) => (
                    <Card key={namespace} className="border-border/50">
                        <CardHeader
                            className="cursor-pointer hover:bg-muted/50 transition-colors py-3"
                            onClick={() => toggleNamespace(namespace)}
                        >
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    {expandedNamespaces.has(namespace) ? (
                                        <ChevronDown className="w-4 h-4" />
                                    ) : (
                                        <ChevronRight className="w-4 h-4" />
                                    )}
                                    <CardTitle className="text-base font-mono">{namespace}</CardTitle>
                                    <Badge variant="secondary">{nsKeys.length}</Badge>

                                    {/* Empty/Missing Indicator */}
                                    {nsKeys.filter(k => !editedValues[k.key]).length > 0 && (
                                        <Badge variant="destructive" className="ml-2 text-[10px] h-5 px-1.5">
                                            {nsKeys.filter(k => !editedValues[k.key]).length} empty
                                        </Badge>
                                    )}
                                </div>
                            </div>
                        </CardHeader>
                        {expandedNamespaces.has(namespace) && (
                            <CardContent className="pt-0 space-y-3">
                                {nsKeys.map((k) => {
                                    const config = STATUS_CONFIG[k.status]
                                    const Icon = config.icon
                                    const editedValue = editedValues[k.key] || ""
                                    const displayEnValue = typeof k.enValue === "string" ? k.enValue : JSON.stringify(k.enValue)
                                    const isChanged = originalValues[k.key] !== editedValue
                                    const isMissing = isMissingTranslation(editedValue)
                                    const enWordCount = displayEnValue.split(/\s+/).length
                                    const targetWordCount = editedValue.split(/\s+/).filter(w => w.length > 0).length
                                    const charDiff = editedValue.length - displayEnValue.length

                                    return (
                                        <div
                                            key={k.key}
                                            className={`grid gap-3 p-4 rounded-lg border transition-colors ${
                                                isMissing
                                                    ? "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900/50"
                                                    : isChanged
                                                    ? "bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/50"
                                                    : "bg-muted/30 border-border/30"
                                            } ${selectedKeys.has(k.key) ? "ring-2 ring-primary" : ""}`}
                                        >
                                            {/* Key header with stats */}
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-2 flex-1">
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedKeys.has(k.key)}
                                                        onChange={() => toggleKeySelection(k.key)}
                                                        className="rounded"
                                                    />
                                                    <code className="text-xs font-mono text-muted-foreground flex-1 break-all">
                                                        {k.key}
                                                    </code>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    {isMissing && (
                                                        <Badge variant="outline" className="bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 text-[10px]">
                                                            <AlertCircle className="w-2.5 h-2.5 mr-1" />
                                                            Missing
                                                        </Badge>
                                                    )}
                                                    {isChanged && !isMissing && (
                                                        <Badge variant="outline" className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 text-[10px]">
                                                            <Zap className="w-2.5 h-2.5 mr-1" />
                                                            Changed
                                                        </Badge>
                                                    )}
                                                    <Badge variant="outline" className={config.bg}>
                                                        <Icon className={`w-3 h-3 mr-1 ${config.color}`} />
                                                        {config.label}
                                                    </Badge>
                                                </div>
                                            </div>

                                            {/* EN value */}
                                            <div className="grid gap-2">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-xs font-medium text-muted-foreground">English (EN)</span>
                                                    <span className="text-xs text-muted-foreground">{enWordCount} words • {displayEnValue.length} chars</span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <div className="flex-1 text-sm bg-background/50 p-3 rounded border border-border/50 max-h-24 overflow-y-auto">
                                                        {displayEnValue || <span className="text-muted-foreground italic">empty</span>}
                                                    </div>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 mt-0.5 flex-shrink-0"
                                                        onClick={() => copyEnValue(k.key, k.enValue)}
                                                        title="Copy EN value"
                                                    >
                                                        <Copy className="w-3 h-3" />
                                                    </Button>
                                                </div>
                                            </div>

                                            {/* Target value (editable) */}
                                            <div className="grid gap-2">
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-xs font-medium text-muted-foreground uppercase">{targetLocale}</span>
                                                        {isMissing && (
                                                            <Badge className="text-[10px] h-5 px-1.5 bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">
                                                                Waiting for Translation
                                                            </Badge>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                        <span>{targetWordCount} words • {editedValue.length} chars</span>
                                                        {charDiff !== 0 && (
                                                            <span className={charDiff > 0 ? "text-blue-600 dark:text-blue-400" : "text-orange-600 dark:text-orange-400"}>
                                                                {charDiff > 0 ? "+" : ""}{charDiff}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                                {showSideBySide ? (
                                                    <div className="grid grid-cols-2 gap-2">
                                                        <div className="text-sm bg-background/50 p-3 rounded border border-border/50 max-h-24 overflow-y-auto">
                                                            {displayEnValue || <span className="text-muted-foreground italic">empty</span>}
                                                        </div>
                                                        {typeof k.enValue === "string" && k.enValue.length > 100 ? (
                                                            <Textarea
                                                                value={editedValue}
                                                                onChange={(e) => handleValueChange(k.key, e.target.value)}
                                                                placeholder="Enter translation..."
                                                                className="flex-1 text-sm min-h-[100px] resize-none"
                                                            />
                                                        ) : (
                                                            <Input
                                                                value={editedValue}
                                                                onChange={(e) => handleValueChange(k.key, e.target.value)}
                                                                placeholder="Enter translation..."
                                                                className="text-sm h-10"
                                                            />
                                                        )}
                                                    </div>
                                                ) : (
                                                    typeof k.enValue === "string" && k.enValue.length > 100 ? (
                                                        <Textarea
                                                            value={editedValue}
                                                            onChange={(e) => handleValueChange(k.key, e.target.value)}
                                                            placeholder="Enter translation..."
                                                            className="flex-1 text-sm min-h-[100px] resize-none"
                                                        />
                                                    ) : (
                                                        <Input
                                                            value={editedValue}
                                                            onChange={(e) => handleValueChange(k.key, e.target.value)}
                                                            placeholder="Enter translation..."
                                                            className="text-sm"
                                                        />
                                                    )
                                                )}
                                            </div>
                                        </div>
                                    )
                                })}
                            </CardContent>
                        )}
                    </Card>
                ))}
            </div>

            {/* Empty State */}
            {filteredKeys.length === 0 && (
                <Card className="border-border/50">
                    <CardContent className="py-12 text-center">
                        <p className="text-muted-foreground">
                            {search || statusFilter.size > 0
                                ? "No keys match your filters"
                                : "No translation keys found"}
                        </p>
                    </CardContent>
                </Card>
            )}
        </div>
    )
}
