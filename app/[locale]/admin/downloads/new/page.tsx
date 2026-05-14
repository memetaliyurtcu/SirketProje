"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Save, Loader2, Upload, X, FileIcon, Plus, Globe } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/textarea"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { ref, uploadBytes, getDownloadURL } from "firebase/storage"
import { storage } from "@/lib/client"
import { ContentViewTracker } from "@/components/content-view-tracker"

const downloadCategories = [
  "Flyer",
  "Book",
  "Newsletter",
  "Seminar",
  "Video",
  "Report",
  "Presentation",
  "Other",
]

const availableLanguages = [
  { code: "EN", label: "English" },
  { code: "DE", label: "German" },
  { code: "TR", label: "Turkish" },
  { code: "RO", label: "Romanian" },
]

interface LanguageVersion {
  language: string
  languageLabel: string
  filePath: string
  fileName: string
  fileSize: number
  fileType: string
  uploading: boolean
}

export default function NewDownloadPage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)

  // Shared metadata for all language versions
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [category, setCategory] = useState("Newsletter")
  const [status, setStatus] = useState<"draft" | "published">("draft")
  const [assetFamily, setAssetFamily] = useState("") // Groups multi-language versions

  // Language versions
  const [versions, setVersions] = useState<LanguageVersion[]>([])

  const addLanguageVersion = (langCode: string) => {
    const lang = availableLanguages.find((l) => l.code === langCode)
    if (!lang) return

    // Don't add duplicate languages
    if (versions.some((v) => v.language === langCode)) return

    setVersions((prev) => [
      ...prev,
      {
        language: langCode,
        languageLabel: lang.label,
        filePath: "",
        fileName: "",
        fileSize: 0,
        fileType: "",
        uploading: false,
      },
    ])
  }

  const removeLanguageVersion = (langCode: string) => {
    setVersions((prev) => prev.filter((v) => v.language !== langCode))
  }

  const handleFileUpload = async (langCode: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Mark as uploading
    setVersions((prev) =>
      prev.map((v) => (v.language === langCode ? { ...v, uploading: true } : v))
    )

    try {
      const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`
      const storageRef = ref(storage, `public/downloads/${safeName}`)
      await uploadBytes(storageRef, file)
      const url = await getDownloadURL(storageRef)

      setVersions((prev) =>
        prev.map((v) =>
          v.language === langCode
            ? {
                ...v,
                filePath: url,
                fileName: file.name,
                fileSize: file.size,
                fileType: file.type,
                uploading: false,
              }
            : v
        )
      )

      // Auto-set title from first upload if empty
      if (!title && versions.length === 0) {
        const cleanTitle = file.name
          .replace(/\.[^/.]+$/, "")
          .replace(/[-_]/g, " ")
          .replace(/\s*(EN|DE|TR|RO)\s*/gi, " ")
          .trim()
        setTitle(cleanTitle)
      }

      // Auto-generate asset family ID if not set
      if (!assetFamily) {
        setAssetFamily(`asset-${Date.now()}`)
      }
    } catch (error) {
      console.error("Error uploading file:", error)
      setVersions((prev) =>
        prev.map((v) => (v.language === langCode ? { ...v, uploading: false } : v))
      )
    }
  }

  const handleSave = async () => {
    if (!title.trim() || versions.length === 0 || versions.every((v) => !v.filePath)) return

    setSaving(true)
    try {
      // Create a download record for each language version
      const familyId = assetFamily || `asset-${Date.now()}`

      for (const version of versions) {
        if (!version.filePath) continue

        const data = {
          title: versions.length > 1 ? `${title} (${version.language})` : title,
          description: description || null,
          category,
          language: version.languageLabel,
          filePath: version.filePath,
          fileName: version.fileName,
          fileSize: version.fileSize,
          fileType: version.fileType,
          status,
          assetFamily: versions.length > 1 ? familyId : null,
        }

        const res = await fetch("/api/admin/downloads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        })

        if (!res.ok) throw new Error("Failed to create download")
      }

      router.push("/admin/downloads")
    } catch (error) {
      console.error("Error saving download:", error)
    } finally {
      setSaving(false)
    }
  }

  const formatFileSize = (bytes: number) => {
    if (!bytes) return ""
    const mb = bytes / (1024 * 1024)
    return mb >= 1 ? `${mb.toFixed(1)} MB` : `${(bytes / 1024).toFixed(1)} KB`
  }

  const unusedLanguages = availableLanguages.filter(
    (lang) => !versions.some((v) => v.language === lang.code)
  )

  const hasAnyFile = versions.some((v) => v.filePath)

  return (
    <div className="space-y-6">
      <ContentViewTracker contentId="admin-download-new" contentType="admin_page" />

      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/admin/downloads">
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-foreground">Upload Downloads</h1>
          <p className="text-muted-foreground">
            Upload files in multiple languages for the same document
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main Form */}
        <div className="lg:col-span-2 space-y-6">
          {/* Document Info */}
          <Card>
            <CardHeader>
              <CardTitle>Document Details</CardTitle>
              <CardDescription>
                These details are shared across all language versions
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Newsletter Issue 1"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief description of the document"
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {downloadCategories.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Language Versions */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Globe className="w-5 h-5" />
                    Language Versions
                  </CardTitle>
                  <CardDescription>Add the same document in different languages</CardDescription>
                </div>
                {unusedLanguages.length > 0 && (
                  <Select onValueChange={addLanguageVersion}>
                    <SelectTrigger className="w-[180px]">
                      <Plus className="w-4 h-4 mr-2" />
                      <SelectValue placeholder="Add language" />
                    </SelectTrigger>
                    <SelectContent>
                      {unusedLanguages.map((lang) => (
                        <SelectItem key={lang.code} value={lang.code}>
                          {lang.label} ({lang.code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {versions.length === 0 ? (
                <div className="py-8 text-center text-muted-foreground border-2 border-dashed rounded-lg">
                  <Globe className="w-12 h-12 mx-auto mb-3 text-muted-foreground/50" />
                  <p className="mb-2">No language versions added yet</p>
                  <p className="text-sm">Click &quot;Add language&quot; to start uploading files</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {versions.map((version) => (
                    <div key={version.language} className="p-4 border rounded-lg bg-muted/30">
                      <div className="flex items-center justify-between mb-3">
                        <Badge variant="secondary" className="text-sm">
                          {version.languageLabel} ({version.language})
                        </Badge>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeLanguageVersion(version.language)}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>

                      {version.filePath ? (
                        <div className="flex items-center gap-3 p-3 bg-background rounded-lg">
                          <FileIcon className="w-8 h-8 text-primary shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{version.fileName}</p>
                            <p className="text-xs text-muted-foreground">
                              {formatFileSize(version.fileSize)} • {version.fileType || "Unknown"}
                            </p>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setVersions((prev) =>
                                prev.map((v) =>
                                  v.language === version.language
                                    ? {
                                        ...v,
                                        filePath: "",
                                        fileName: "",
                                        fileSize: 0,
                                        fileType: "",
                                      }
                                    : v
                                )
                              )
                            }}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      ) : (
                        <label className="flex flex-col items-center justify-center h-24 bg-background rounded-lg border-2 border-dashed border-border cursor-pointer hover:border-primary transition-colors">
                          <input
                            type="file"
                            className="hidden"
                            onChange={(e) => handleFileUpload(version.language, e)}
                            disabled={version.uploading}
                          />
                          {version.uploading ? (
                            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                          ) : (
                            <>
                              <Upload className="w-6 h-6 text-muted-foreground mb-1" />
                              <span className="text-sm text-muted-foreground">
                                Upload {version.languageLabel} version
                              </span>
                            </>
                          )}
                        </label>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Publish</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="status">Published</Label>
                <Switch
                  id="status"
                  checked={status === "published"}
                  onCheckedChange={(checked) => setStatus(checked ? "published" : "draft")}
                />
              </div>

              {versions.length > 1 && (
                <div className="p-3 bg-muted rounded-lg text-sm">
                  <p className="font-medium mb-1">Multi-language upload</p>
                  <p className="text-muted-foreground">
                    {versions.filter((v) => v.filePath).length} of {versions.length} files ready
                  </p>
                </div>
              )}

              <Button
                onClick={handleSave}
                disabled={saving || !title.trim() || !hasAnyFile}
                className="w-full"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}
                Upload{" "}
                {versions.filter((v) => v.filePath).length > 1
                  ? `${versions.filter((v) => v.filePath).length} Downloads`
                  : "Download"}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick Add</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Quickly add all available languages:
              </p>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  availableLanguages.forEach((lang) => {
                    if (!versions.some((v) => v.language === lang.code)) {
                      addLanguageVersion(lang.code)
                    }
                  })
                }}
                disabled={versions.length === availableLanguages.length}
              >
                <Plus className="w-4 h-4 mr-2" />
                Add All Languages
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
