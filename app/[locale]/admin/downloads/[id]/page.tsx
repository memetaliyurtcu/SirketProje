"use client"

import { useState, useEffect, use } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Save, Loader2, Upload, X, FileIcon, History } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ref, uploadBytes, getDownloadURL } from "firebase/storage"
import { storage } from "@/lib/client"
import { ContentViewTracker } from "@/components/content-view-tracker"
import { DocumentHistory } from "@/components/admin/document-history"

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

const languages = [
  "English",
  "German",
  "Turkish",
  "Romanian",
  "Multiple",
]

interface PageProps {
  params: Promise<{ id: string }>
}

export default function EditDownloadPage({ params }: PageProps) {
  const { id } = use(params)
  const isNew = id === "new"
  const router = useRouter()

  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [activeTab, setActiveTab] = useState("details")

  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [category, setCategory] = useState("Other")
  const [language, setLanguage] = useState("English")
  const [filePath, setFilePath] = useState("")
  const [fileName, setFileName] = useState("")
  const [fileSize, setFileSize] = useState(0)
  const [fileType, setFileType] = useState("")
  const [status, setStatus] = useState<"draft" | "published">("draft")

  useEffect(() => {
    if (!isNew) {
      fetchDownload()
    }
  }, [id, isNew])

  const fetchDownload = async () => {
    try {
      const res = await fetch(`/api/admin/downloads/${id}`)
      if (!res.ok) throw new Error("Failed to fetch download")

      const data = await res.json()
      const download = data.download

      setTitle(download.title || "")
      setDescription(download.description || "")
      setCategory(download.category || "Other")
      setLanguage(download.language || "English")
      setFilePath(download.filePath || "")
      setFileName(download.fileName || "")
      setFileSize(download.fileSize || 0)
      setFileType(download.fileType || "")
      setStatus(download.status || "draft")
    } catch (error) {
      console.error("Error fetching download:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    try {
      const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`
      const storageRef = ref(storage, `public/downloads/${safeName}`)
      await uploadBytes(storageRef, file)
      const url = await getDownloadURL(storageRef)

      setFilePath(url)
      setFileName(file.name)
      setFileSize(file.size)
      setFileType(file.type)

      // Auto-set title from filename if empty
      if (!title) {
        setTitle(file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " "))
      }
    } catch (error) {
      console.error("Error uploading file:", error)
    } finally {
      setUploading(false)
    }
  }

  const handleSave = async () => {
    if (!title.trim() || !filePath) return

    setSaving(true)
    try {
      const data = {
        title,
        description: description || null,
        category,
        language,
        filePath,
        fileName,
        fileSize,
        fileType,
        status,
      }

      if (isNew) {
        const res = await fetch("/api/admin/downloads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data)
        })
        if (!res.ok) throw new Error("Failed to create download")
      } else {
        const res = await fetch(`/api/admin/downloads/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data)
        })
        if (!res.ok) throw new Error("Failed to update download")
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

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <ContentViewTracker contentId={`admin-download-detail-${id}`} contentType="admin_page" />
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/admin/downloads">
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            {isNew ? "Upload File" : "Edit Download"}
          </h1>
          <p className="text-muted-foreground">
            {isNew ? "Upload a new downloadable file" : "Update download details"}
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          {!isNew && (
            <TabsTrigger value="history" className="flex items-center gap-1">
              <History className="w-4 h-4" />
              History
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="details" className="mt-6">
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Main Form */}
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>File Upload</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {filePath ? (
                    <div className="flex items-center gap-4 p-4 bg-muted rounded-lg">
                      <FileIcon className="w-10 h-10 text-primary" />
                      <div className="flex-1">
                        <p className="font-medium">{fileName}</p>
                        <p className="text-sm text-muted-foreground">
                          {formatFileSize(fileSize)} • {fileType || "Unknown type"}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setFilePath("")
                          setFileName("")
                          setFileSize(0)
                          setFileType("")
                        }}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center h-40 bg-muted rounded-lg border-2 border-dashed border-border cursor-pointer hover:border-primary transition-colors">
                      <input
                        type="file"
                        className="hidden"
                        onChange={handleFileUpload}
                        disabled={uploading}
                      />
                      {uploading ? (
                        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                      ) : (
                        <>
                          <Upload className="w-8 h-8 text-muted-foreground mb-2" />
                          <span className="text-sm text-muted-foreground">
                            Click to upload a file (PDF, DOC, ZIP, etc.)
                          </span>
                        </>
                      )}
                    </label>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Download Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Title *</Label>
                    <Input
                      id="title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Download title"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Brief description of the download"
                      rows={3}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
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
                    <div className="space-y-2">
                      <Label htmlFor="language">Language</Label>
                      <Select value={language} onValueChange={setLanguage}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {languages.map((l) => (
                            <SelectItem key={l} value={l}>
                              {l}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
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
                      onCheckedChange={(checked) =>
                        setStatus(checked ? "published" : "draft")
                      }
                    />
                  </div>

                  <Button
                    onClick={handleSave}
                    disabled={saving || !title.trim() || !filePath}
                    className="w-full"
                  >
                    {saving ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                      <Save className="w-4 h-4 mr-2" />
                    )}
                    {isNew ? "Upload Download" : "Save Changes"}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {!isNew && (
          <TabsContent value="history" className="mt-6">
            <DocumentHistory
              targetType="download"
              targetId={id}
              canRevert={true}
              onReverted={fetchDownload}
            />
          </TabsContent>
        )}
      </Tabs>
    </div>
  )
}
