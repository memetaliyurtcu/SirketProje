"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import {
  Languages,
  RefreshCw,
  Download,
  Upload,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowRight,
  Loader2,
} from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useAuth } from "@/components/auth-provider"
import { ContentViewTracker } from "@/components/content-view-tracker"

interface LocaleStats {
  locale: string
  localeName: string
  flag: string
  totalKeys: number
  translatedCount: number
  emptyCount: number
  missingCount: number
  extraCount: number
  typeMismatchCount: number
  missingContentCount: number
  completionPercent: number
  completionPercentStrict: number
  approved: boolean
  updatedAt: string | null
  updatedBy: string | null
}

export default function I18nOverviewPage() {
  const [stats, setStats] = useState<LocaleStats[]>([])
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false)
  const [uploadLocale, setUploadLocale] = useState<string>("")
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [uploadMerge, setUploadMerge] = useState(true)
  const [uploadOverwrite, setUploadOverwrite] = useState(true)
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [newLocale, setNewLocale] = useState({ code: "", name: "", flag: "" })
  const [adding, setAdding] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [addError, setAddError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()
  const { isAdmin } = useAuth()
  const t = useTranslations("Admin")

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/i18n/status")
      const data = await res.json()
      setStats(data.stats || [])
    } catch (error) {
      console.error("Failed to fetch i18n stats:", error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchStats()
  }, [fetchStats])

  const handleSync = async (locale: string) => {
    if (!isAdmin || syncing) return
    setSyncing(locale)
    try {
      const res = await fetch("/api/admin/i18n/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale }),
      })
      const data = await res.json()
      if (data.success) {
        await fetchStats()
      }
    } catch (error) {
      console.error("Sync failed:", error)
    } finally {
      setSyncing(null)
    }
  }

  const handleDownload = async (locale: string, missingOnly: boolean = false) => {
    try {
      const url = `/api/admin/i18n/download?locale=${locale}&missingOnly=${missingOnly}`
      // Trigger browser download
      const link = document.createElement("a")
      link.href = url
      link.download = missingOnly ? `${locale}_missing.json` : `${locale}.json`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } catch (error) {
      console.error("Download failed:", error)
    }
  }

  const handleDownloadAll = async () => {
    if (exporting) return
    setExporting(true)
    try {
      // Download each locale as a separate file
      for (const stat of stats) {
        await handleDownload(stat.locale)
        // Small delay between downloads
        await new Promise((resolve) => setTimeout(resolve, 200))
      }
    } finally {
      setExporting(false)
    }
  }

  const handleDownloadAllMissing = async () => {
    if (exporting) return
    setExporting(true)
    try {
      // Download missing keys for locales that have missing translations
      const localesWithMissing = stats.filter((s) => s.missingCount > 0 && s.locale !== "en")
      for (const stat of localesWithMissing) {
        await handleDownload(stat.locale, true)
        await new Promise((resolve) => setTimeout(resolve, 200))
      }
      if (localesWithMissing.length === 0) {
        alert("All translations are complete!")
      }
    } finally {
      setExporting(false)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (!file.name.endsWith(".json")) {
        setUploadError("File must be a .json file")
        setUploadFile(null)
        return
      }
      setUploadFile(file)
      setUploadError(null)
    }
  }

  const handleUpload = async () => {
    if (!isAdmin || !uploadFile || uploading) return

    setUploading(true)
    setUploadError(null)

    try {
      // Read file content
      const content = await uploadFile.text()
      let messages: Record<string, unknown>

      try {
        messages = JSON.parse(content)
      } catch {
        setUploadError("Invalid JSON format")
        setUploading(false)
        return
      }

      // Upload to API
      const res = await fetch("/api/admin/i18n/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locale: uploadLocale,
          messages,
          merge: uploadMerge,
          overwrite: uploadOverwrite,
        }),
      })

      const data = await res.json()

      if (data.success) {
        setUploadDialogOpen(false)
        setUploadFile(null)
        setUploadMerge(true)
        setUploadOverwrite(true)
        if (fileInputRef.current) fileInputRef.current.value = ""
        await fetchStats()
        const msg = data.merged
          ? `Merged ${data.keyCount} keys into ${uploadLocale} (total: ${data.totalKeyCount} keys)`
          : `Uploaded ${data.keyCount} keys to ${uploadLocale}`
        alert(msg)
      } else {
        setUploadError(data.error || "Upload failed")
      }
    } catch (error) {
      console.error("Upload failed:", error)
      setUploadError("Upload failed. Please try again.")
    } finally {
      setUploading(false)
    }
  }

  const handleAddLocale = async () => {
    if (!isAdmin || !newLocale.code || !newLocale.name || adding) return

    setAdding(true)
    setAddError(null)

    try {
      const res = await fetch("/api/admin/i18n/locales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: newLocale.code.toLowerCase(),
          name: newLocale.name,
          flag: newLocale.flag || "🌐",
        }),
      })

      const data = await res.json()

      if (data.success) {
        setAddDialogOpen(false)
        setNewLocale({ code: "", name: "", flag: "" })
        await fetchStats()
      } else {
        setAddError(data.error || "Failed to add locale")
      }
    } catch (error) {
      console.error("Add locale failed:", error)
      setAddError("Failed to add locale. Please try again.")
    } finally {
      setAdding(false)
    }
  }

  const handleRefreshCache = async () => {
    if (!isAdmin || refreshing) return
    setRefreshing(true)
    try {
      const res = await fetch("/api/admin/i18n/revalidate", { method: "POST" })
      if (res.ok) {
        alert("Cache cleared successfully")
      } else {
        alert("Failed to clear cache")
      }
    } catch (error) {
      console.error("Cache clear failed:", error)
      alert("Failed to clear cache")
    } finally {
      setRefreshing(false)
    }
  }

  const getStatusColor = (stat: LocaleStats) => {
    if (stat.locale === "en") return "bg-green-500"
    if (stat.completionPercent === 100 && stat.approved) return "bg-green-500"
    if (stat.completionPercent === 100) return "bg-blue-500"
    if (stat.completionPercent >= 80) return "bg-yellow-500"
    return "bg-red-500"
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-100">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  const enStats = stats.find((s) => s.locale === "en")
  const targetStats = stats

  return (
    <div className="space-y-6">
      <ContentViewTracker contentId="admin-i18n" contentType="admin_page" />

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
            <Languages className="w-8 h-8" />
            Translation Manager
          </h1>
          <p className="text-muted-foreground">
            Manage translations across all locales. English is the source language.
          </p>
        </div>
        {isAdmin && (
          <div className="flex gap-2">
            <Button onClick={() => setAddDialogOpen(true)} variant="outline">
              <Plus className="w-4 h-4 mr-2" />
              Add Language
            </Button>
            <Button onClick={handleRefreshCache} variant="outline" disabled={refreshing}>
              {refreshing ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4 mr-2" />
              )}
              Refresh Cache
            </Button>
            <Button onClick={() => setUploadDialogOpen(true)} variant="outline">
              <Upload className="w-4 h-4 mr-2" />
              Upload JSON
            </Button>
            <Button onClick={handleDownloadAll} variant="outline" disabled={exporting}>
              {exporting ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Download className="w-4 h-4 mr-2" />
              )}
              Download All
            </Button>
          </div>
        )}
      </div>

      {/* Add Language Dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Language</DialogTitle>
            <DialogDescription>
              Add a new language to the translation system. The locale code should be a 2-5 letter
              code (e.g., &quot;fr&quot;, &quot;es&quot;, &quot;zh&quot;).
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Locale Code *</Label>
              <Input
                placeholder="e.g., fr, es, zh"
                value={newLocale.code}
                onChange={(e) => setNewLocale({ ...newLocale, code: e.target.value })}
                maxLength={5}
              />
            </div>
            <div className="space-y-2">
              <Label>Display Name *</Label>
              <Input
                placeholder="e.g., French (Français)"
                value={newLocale.name}
                onChange={(e) => setNewLocale({ ...newLocale, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Flag Emoji</Label>
              <Input
                placeholder="e.g., 🇫🇷"
                value={newLocale.flag}
                onChange={(e) => setNewLocale({ ...newLocale, flag: e.target.value })}
                maxLength={4}
              />
            </div>
            {addError && <p className="text-sm text-destructive">{addError}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleAddLocale}
              disabled={!newLocale.code || !newLocale.name || adding}
            >
              {adding ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Adding...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Language
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Upload Dialog */}
      <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload Translation JSON</DialogTitle>
            <DialogDescription>
              Upload a JSON file to update translations for a locale. You can upload a partial file
              - only provided keys will be updated.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Target Locale</Label>
              <Select value={uploadLocale} onValueChange={setUploadLocale}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {stats.map((stat) => (
                    <SelectItem key={stat.locale} value={stat.locale}>
                      {stat.flag} {stat.localeName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>JSON File</Label>
              <Input ref={fileInputRef} type="file" accept=".json" onChange={handleFileChange} />
              {uploadFile && (
                <p className="text-sm text-muted-foreground">
                  Selected: {uploadFile.name} ({Math.round(uploadFile.size / 1024)} KB)
                </p>
              )}
            </div>
            <div className="flex items-center justify-between space-x-2">
              <div className="space-y-0.5">
                <Label htmlFor="merge-mode">Merge with existing</Label>
                <p className="text-xs text-muted-foreground">
                  Only update provided keys, keep existing translations
                </p>
              </div>
              <Switch id="merge-mode" checked={uploadMerge} onCheckedChange={setUploadMerge} />
            </div>
            {uploadMerge && (
              <div className="flex items-center justify-between space-x-2 ml-4">
                <div className="space-y-0.5">
                  <Label htmlFor="overwrite-mode">Overwrite existing values</Label>
                  <p className="text-xs text-muted-foreground">
                    Update values even if they already exist
                  </p>
                </div>
                <Switch
                  id="overwrite-mode"
                  checked={uploadOverwrite}
                  onCheckedChange={setUploadOverwrite}
                />
              </div>
            )}
            {uploadError && <p className="text-sm text-destructive">{uploadError}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUploadDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpload} disabled={!uploadFile || uploading}>
              {uploading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  Upload
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Source Language Info */}
      {enStats && (
        <Card className="border-blue-200/50 bg-blue-50 dark:border-blue-900/50 dark:bg-blue-900/20">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{enStats.flag}</span>
                <div>
                  <CardTitle>{enStats.localeName}</CardTitle>
                  <CardDescription>Source Language</CardDescription>
                </div>
              </div>
              <Badge
                variant="outline"
                className="bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
              >
                <CheckCircle2 className="w-3 h-3 mr-1" />
                {enStats.totalKeys} keys
              </Badge>
            </div>
          </CardHeader>
        </Card>
      )}

      {/* Target Locales Grid */}
      <div className="grid gap-4 md:grid-cols-3">
        {targetStats.map((stat) => (
          <Card key={stat.locale} className="border-border/50 hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{stat.flag}</span>
                  <div>
                    <CardTitle className="text-lg">{stat.localeName}</CardTitle>
                    <CardDescription className="text-xs">
                      {stat.updatedBy ? `Last: ${stat.updatedBy}` : "Not synced yet"}
                    </CardDescription>
                  </div>
                </div>
                {stat.approved && (
                  <Badge
                    variant="outline"
                    className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                  >
                    <CheckCircle2 className="w-3 h-3 mr-1" />
                    Approved
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Progress Bar - Strict (excluding [MISSING]) */}
              <div className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Completion</span>
                  <span className="font-medium">
                    {stat.completionPercentStrict ?? stat.completionPercent ?? 0}%
                  </span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full ${getStatusColor(stat)} transition-all`}
                    style={{
                      width: `${stat.completionPercentStrict ?? stat.completionPercent ?? 0}%`,
                    }}
                  />
                </div>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                  <span>{stat.translatedCount} translated</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-yellow-500" />
                  <span>{stat.emptyCount} empty</span>
                </div>
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-500" />
                  <span>{stat.missingCount} missing</span>
                </div>
                {stat.missingContentCount > 0 && (
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-red-600" />
                    <span>{stat.missingContentCount ?? 0} [MISSING]</span>
                  </div>
                )}
                {stat.extraCount > 0 && (
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-purple-500" />
                    <span>{stat.extraCount} extra</span>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-2 pt-2">
                <Button asChild variant="default" size="sm" className="flex-1">
                  <Link href={`/admin/i18n/${stat.locale}`}>
                    Edit
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDownload(stat.locale)}
                  title="Download all translations"
                >
                  <Download className="w-4 h-4" />
                </Button>
                {(stat.missingCount > 0 ||
                  stat.emptyCount > 0 ||
                  (stat.missingContentCount ?? 0) > 0) && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDownload(stat.locale, true)}
                    title="Download missing/empty keys only"
                    className="text-yellow-600 border-yellow-300 hover:bg-yellow-50 dark:hover:bg-yellow-950"
                  >
                    <Download className="w-4 h-4" />
                    <span className="ml-1 text-xs">
                      {(stat.missingCount ?? 0) +
                        (stat.emptyCount ?? 0) +
                        (stat.missingContentCount ?? 0)}
                    </span>
                  </Button>
                )}
                {isAdmin && stat.missingCount > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleSync(stat.locale)}
                    disabled={syncing === stat.locale}
                  >
                    {syncing === stat.locale ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <RefreshCw className="w-4 h-4" />
                    )}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Help Text */}
      <Card className="border-border/50 bg-muted/30">
        <CardContent className="pt-6">
          <h3 className="font-semibold mb-2">How Translation Sync Works</h3>
          <ul className="text-sm text-muted-foreground space-y-1">
            <li>
              • <strong>English (en.json)</strong> is the source of truth for all translation keys
            </li>
            <li>
              • <strong>Download</strong> button downloads all translations; yellow button downloads
              only missing keys
            </li>
            <li>
              • <strong>Upload JSON</strong> lets you import translations - with &quot;Merge&quot;
              enabled, only provided keys are updated
            </li>
            <li>
              • <strong>Sync</strong> adds missing keys from EN with empty values (admin only)
            </li>
            <li>
              • <strong>Edit</strong> to fill in real translations for each locale
            </li>
            <li>
              • <strong>Export to Files</strong> writes Firestore translations back to
              messages/*.json files on server
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
