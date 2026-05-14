"use client"

import { useState, useEffect, use } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { ArrowLeft, Save, Loader2, Upload, X, History, Plus, Trash2, RefreshCw, Globe } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { ref, uploadBytes, getDownloadURL } from "firebase/storage"
import { storage, auth } from "@/lib/client"
import type { ProjectActivityCategory, ProjectActivity, ContentBlock, Attachment } from "@/lib/types"
import { ContentViewTracker } from "@/components/content-view-tracker"
import { DocumentHistory } from "@/components/admin/document-history"
import { SUPPORTED_LOCALES, LOCALE_NAMES, LOCALE_FLAGS } from "@/i18n/config"

type LocalizedField = Record<string, string>

const EMPTY_LOCALIZED: LocalizedField = Object.fromEntries(
  SUPPORTED_LOCALES.map((l) => [l, ""])
)

/** Extract a string value from either a plain string or a localized object */
function toLocalized(value: unknown): LocalizedField {
  if (!value) return { ...EMPTY_LOCALIZED }
  if (typeof value === "string") return { ...EMPTY_LOCALIZED, en: value }
  if (typeof value === "object" && value !== null) {
    return { ...EMPTY_LOCALIZED, ...(value as Record<string, string>) }
  }
  return { ...EMPTY_LOCALIZED }
}

/** Get display value: first non-empty locale, preferring en */
function displayValue(loc: LocalizedField): string {
  return loc.en || Object.values(loc).find((v) => v.trim()) || ""
}

const categoryOptions: { value: ProjectActivityCategory; label: string }[] = [
  { value: "tpm", label: "Transnational Project Meeting" },
  { value: "material-development", label: "Material Development" },
  { value: "testing-phase", label: "Testing Phase" },
  { value: "multiplier-event", label: "Multiplier Event" },
  { value: "dissemination", label: "Dissemination" },
  { value: "training-workshop", label: "Training Workshop" },
  { value: "seminar", label: "Seminar" },
]

interface PageProps {
  params: Promise<{ id: string }>
}

export default function EditProjectActivityPage({ params }: PageProps) {
  const { id } = use(params)
  const isNew = id === "new"
  const router = useRouter()

  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [activeTab, setActiveTab] = useState("details")
  const [activeLang, setActiveLang] = useState("en")

  // Localized fields
  const [title, setTitle] = useState<LocalizedField>({ ...EMPTY_LOCALIZED })
  const [description, setDescription] = useState<LocalizedField>({ ...EMPTY_LOCALIZED })

  // Non-localized fields
  const [slug, setSlug] = useState("")
  const [category, setCategory] = useState<ProjectActivityCategory>("tpm")
  const [location, setLocation] = useState("")
  const [date, setDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [dateTBD, setDateTBD] = useState(false)
  const [coverImage, setCoverImage] = useState("")
  const [coverImagePreview, setCoverImagePreview] = useState("")
  const [status, setStatus] = useState<"draft" | "published">("draft")
  const [underDevelopment, setUnderDevelopment] = useState(false)
  const [sortOrder, setSortOrder] = useState(0)
  const [participants, setParticipants] = useState(0)
  const [gallery, setGallery] = useState<string[]>([])
  const [galleryPreview, setGalleryPreview] = useState<string[]>([])
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const [newAttachmentTitle, setNewAttachmentTitle] = useState("")
  const [newAttachmentStoragePath, setNewAttachmentStoragePath] = useState("")
  const [newAttachmentLang, setNewAttachmentLang] = useState("all")
  const [uploadingAttachment, setUploadingAttachment] = useState(false)

  useEffect(() => {
    if (!isNew) {
      fetchActivity()
    }
  }, [id, isNew])

  const fetchActivity = async () => {
    try {
      const res = await fetch(`/api/admin/project-activities/${id}`)
      if (!res.ok) throw new Error("Failed to fetch activity")

      const data = await res.json()
      const activity = data.activity

      setTitle(toLocalized(activity.title))
      setDescription(toLocalized(activity.description))
      setSlug(activity.slug || "")
      setCategory(activity.category || "tpm")
      setLocation(activity.location || "")
      setDateTBD(activity.dateTBD || false)
      setParticipants(activity.participants || 0)
      setGallery(activity.gallery || [])
      setGalleryPreview(activity.gallery || [])
      setAttachments(activity.attachments || [])
      if (activity.date) {
        setDate(activity.date.split("T")[0])
      }
      if (activity.endDate) {
        setEndDate(activity.endDate.split("T")[0])
      }
      setCoverImage(activity.coverImage || "")
      setCoverImagePreview(activity.coverImage || "")
      setStatus(activity.status || "draft")
      setUnderDevelopment(activity.underDevelopment || false)
      setSortOrder(activity.sortOrder || 0)
    } catch (error) {
      console.error("Error fetching activity:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      alert("Please select a valid image file")
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("File size must be less than 5MB")
      return
    }

    setUploading(true)
    try {
      const currentUser = auth.currentUser
      if (!currentUser) {
        throw new Error("User not authenticated. Please log in first.")
      }

      const fileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`
      const storageRef = ref(storage, `public/project-activity/${fileName}`)

      const snapshot = await uploadBytes(storageRef, file)
      const url = await getDownloadURL(snapshot.ref)

      setCoverImage(url)
      setCoverImagePreview(url)
    } catch (error) {
      console.error("Error uploading image:", error)
      const errorMsg = error instanceof Error ? error.message : "Failed to upload image"
      alert(`Upload failed: ${errorMsg}`)
    } finally {
      setUploading(false)
    }
  }

  const generateSlug = (text: string) => {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
  }

  const handleGalleryImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      alert("Please select a valid image file")
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("File size must be less than 5MB")
      return
    }

    setUploading(true)
    try {
      const currentUser = auth.currentUser
      if (!currentUser) {
        throw new Error("User not authenticated. Please log in first.")
      }

      const fileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`
      const storageRef = ref(storage, `public/project-activity/gallery/${fileName}`)

      const snapshot = await uploadBytes(storageRef, file)
      const url = await getDownloadURL(snapshot.ref)

      setGallery([...gallery, url])
      setGalleryPreview([...galleryPreview, url])
    } catch (error) {
      console.error("Error uploading image:", error)
      alert(`Upload failed: ${error instanceof Error ? error.message : "Unknown error"}`)
    } finally {
      setUploading(false)
    }
  }

  const removeGalleryImage = (index: number) => {
    setGallery(gallery.filter((_, i) => i !== index))
    setGalleryPreview(galleryPreview.filter((_, i) => i !== index))
  }

  const addAttachment = () => {
    if (!newAttachmentTitle.trim() || !newAttachmentStoragePath.trim()) return
    setAttachments([...attachments, {
      id: `att_${Date.now()}`,
      title: newAttachmentTitle,
      fileType: "application/pdf",
      fileSize: 0,
      storagePath: newAttachmentStoragePath,
      language: newAttachmentLang === "all" ? undefined : newAttachmentLang,
    }])
    setNewAttachmentTitle("")
    setNewAttachmentStoragePath("")
    setNewAttachmentLang("all")
  }

  const removeAttachment = (index: number) => {
    setAttachments(attachments.filter((_, i) => i !== index))
  }

  const handleAttachmentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 50 * 1024 * 1024) {
      alert("File size must be less than 50MB")
      return
    }

    setUploadingAttachment(true)
    try {
      const currentUser = auth.currentUser
      if (!currentUser) {
        throw new Error("User not authenticated. Please log in first.")
      }

      const fileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`
      const storageRef = ref(storage, `public/project-activity/attachments/${fileName}`)

      const snapshot = await uploadBytes(storageRef, file)
      const url = await getDownloadURL(snapshot.ref)

      setNewAttachmentStoragePath(url)
    } catch (error) {
      console.error("Error uploading attachment:", error)
      alert(`Upload failed: ${error instanceof Error ? error.message : "Unknown error"}`)
    } finally {
      setUploadingAttachment(false)
    }
  }

  const handleSync = async () => {
    console.log("Sync triggered")
  }

  // Count how many languages have content
  const filledLangs = (field: LocalizedField) =>
    SUPPORTED_LOCALES.filter((l) => field[l]?.trim()).length

  const handleSave = async () => {
    if (!title.en.trim()) return

    setSaving(true)
    try {
      const data = {
        title,
        slug: slug || generateSlug(title.en),
        description,
        category,
        location: location || null,
        dateTBD,
        date: dateTBD ? null : (date || null),
        endDate: dateTBD ? null : (endDate || null),
        coverImage: coverImage || null,
        status,
        underDevelopment,
        sortOrder,
        participants: participants || null,
        gallery: gallery || [],
        attachments: attachments || [],
      }

      if (isNew) {
        const res = await fetch("/api/admin/project-activities", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data)
        })
        if (!res.ok) throw new Error("Failed to create activity")
      } else {
        const res = await fetch(`/api/admin/project-activities/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data)
        })
        if (!res.ok) throw new Error("Failed to update activity")
      }

      router.push("/admin/project-activity")
    } catch (error) {
      console.error("Error saving activity:", error)
    } finally {
      setSaving(false)
    }
  }

  // Helper to update a single locale in a localized field
  const updateLocalized = (
    setter: React.Dispatch<React.SetStateAction<LocalizedField>>,
    locale: string,
    value: string
  ) => {
    setter((prev) => ({ ...prev, [locale]: value }))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-0">
      <ContentViewTracker contentId={`admin-project-activity-detail-${id}`} contentType="admin_page" />

      {/* Sticky Header */}
      <div className="sticky top-0 z-40 bg-background/95 border-b border-border/50 backdrop-blur">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" asChild>
              <Link href="/admin/project-activity">
                <ArrowLeft className="w-4 h-4" />
              </Link>
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-foreground">
                {isNew ? "Add Project Activity" : "Edit Project Activity"}
              </h1>
              <p className="text-sm text-muted-foreground">
                {displayValue(title) || "Untitled"} {status === "published" && <Badge className="ml-2">Published</Badge>}
              </p>
            </div>
          </div>
          <Button
            onClick={handleSave}
            disabled={saving || !title.en.trim()}
            size="lg"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            {isNew ? "Create" : "Save"}
          </Button>
        </div>
      </div>

      <div className="p-6 space-y-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="media">Media</TabsTrigger>
            <TabsTrigger value="attachments">Attachments</TabsTrigger>
            {!isNew && (
              <TabsTrigger value="history" className="flex items-center gap-1">
                <History className="w-4 h-4" />
                History
              </TabsTrigger>
            )}
          </TabsList>

          {/* Details Tab */}
          <TabsContent value="details" className="mt-6 space-y-6">
            <div className="grid lg:grid-cols-3 gap-6">
              {/* Main Content */}
              <div className="lg:col-span-2 space-y-6">
                {/* Localized Content Card */}
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-2">
                        <Globe className="w-5 h-5" />
                        Content
                      </CardTitle>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <span>Title: {filledLangs(title)}/{SUPPORTED_LOCALES.length}</span>
                        <span className="mx-1">|</span>
                        <span>Desc: {filledLangs(description)}/{SUPPORTED_LOCALES.length}</span>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <Tabs value={activeLang} onValueChange={setActiveLang}>
                      <TabsList className="mb-4">
                        {SUPPORTED_LOCALES.map((locale) => (
                          <TabsTrigger key={locale} value={locale} className="gap-1.5">
                            <span>{LOCALE_FLAGS[locale]}</span>
                            <span className="uppercase text-xs">{locale}</span>
                            {locale === "en" && <span className="text-[10px] text-muted-foreground">*</span>}
                            {title[locale]?.trim() && (
                              <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                            )}
                          </TabsTrigger>
                        ))}
                      </TabsList>

                      {SUPPORTED_LOCALES.map((locale) => (
                        <TabsContent key={locale} value={locale} className="space-y-4 mt-0">
                          <div className="space-y-2">
                            <Label htmlFor={`title-${locale}`}>
                              Title {locale === "en" && <span className="text-destructive">*</span>}
                              <span className="text-xs text-muted-foreground ml-2">({LOCALE_NAMES[locale]})</span>
                            </Label>
                            <Input
                              id={`title-${locale}`}
                              value={title[locale] || ""}
                              onChange={(e) => {
                                updateLocalized(setTitle, locale, e.target.value)
                                if (isNew && locale === "en" && !slug) {
                                  setSlug(generateSlug(e.target.value))
                                }
                              }}
                              placeholder={
                                locale === "en"
                                  ? "Activity title (required)"
                                  : title.en
                                    ? `Translation of: "${title.en}"`
                                    : "Enter English title first"
                              }
                              className="text-lg"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor={`description-${locale}`}>
                              Description
                              <span className="text-xs text-muted-foreground ml-2">({LOCALE_NAMES[locale]})</span>
                            </Label>
                            <Textarea
                              id={`description-${locale}`}
                              value={description[locale] || ""}
                              onChange={(e) => updateLocalized(setDescription, locale, e.target.value)}
                              placeholder={
                                locale === "en"
                                  ? "Brief description of the activity"
                                  : description.en
                                    ? `Translation of: "${description.en.slice(0, 80)}${description.en.length > 80 ? '...' : ''}"`
                                    : "Enter English description first"
                              }
                              rows={4}
                            />
                          </div>

                          {locale !== "en" && !title[locale]?.trim() && title.en?.trim() && (
                            <p className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1">
                              <Globe className="w-3 h-3" />
                              No {LOCALE_NAMES[locale]} translation yet. English will be shown as fallback.
                            </p>
                          )}
                        </TabsContent>
                      ))}
                    </Tabs>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Category & Location</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="category">Category *</Label>
                        <Select value={category} onValueChange={(v) => setCategory(v as ProjectActivityCategory)}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {categoryOptions.map((opt) => (
                              <SelectItem key={opt.value} value={opt.value}>
                                {opt.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="location">Location</Label>
                        <Input
                          id="location"
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                          placeholder="City, Country or Online"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Schedule & Details</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center gap-2 pb-2">
                      <Switch
                        id="dateTBD"
                        checked={dateTBD}
                        onCheckedChange={(checked) => {
                          setDateTBD(checked)
                          if (checked) {
                            setDate("")
                            setEndDate("")
                          }
                        }}
                      />
                      <Label htmlFor="dateTBD" className="text-sm cursor-pointer">
                        Date not yet planned (TBD)
                      </Label>
                    </div>

                    {!dateTBD && (
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="date">Start Date</Label>
                          <Input
                            id="date"
                            type="date"
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="endDate">End Date</Label>
                          <Input
                            id="endDate"
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                          />
                        </div>
                      </div>
                    )}

                    <div className="space-y-2">
                      <Label htmlFor="participants">Number of Participants</Label>
                      <Input
                        id="participants"
                        type="number"
                        min="0"
                        value={participants}
                        onChange={(e) => setParticipants(parseInt(e.target.value) || 0)}
                        placeholder="0"
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Advanced Settings</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="slug">URL Slug</Label>
                      <Input
                        id="slug"
                        value={slug}
                        onChange={(e) => setSlug(e.target.value)}
                        placeholder="activity-url-slug"
                      />
                      <p className="text-xs text-muted-foreground">
                        Used in URLs. Auto-generated from English title if empty.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="sortOrder">Sort Order</Label>
                      <Input
                        id="sortOrder"
                        type="number"
                        value={sortOrder}
                        onChange={(e) => setSortOrder(parseInt(e.target.value) || 0)}
                        placeholder="0"
                      />
                      <p className="text-xs text-muted-foreground">
                        Lower numbers appear first in lists
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Right Sidebar */}
              <div className="space-y-6">
                <Card className="border-primary/20 bg-primary/5">
                  <CardHeader>
                    <CardTitle className="text-base">Publish Status</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <Label htmlFor="status" className="text-sm font-medium">Published</Label>
                          <p className="text-xs text-muted-foreground">Visible to public</p>
                        </div>
                        <Switch
                          id="status"
                          checked={status === "published"}
                          onCheckedChange={(checked) =>
                            setStatus(checked ? "published" : "draft")
                          }
                        />
                      </div>

                      <div className="h-px bg-border/50"></div>

                      <div className="flex items-center justify-between">
                        <div>
                          <Label htmlFor="underDev" className="text-sm font-medium">Under Development</Label>
                          <p className="text-xs text-muted-foreground">Show banner on page</p>
                        </div>
                        <Switch
                          id="underDev"
                          checked={underDevelopment}
                          onCheckedChange={setUnderDevelopment}
                        />
                      </div>
                    </div>

                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={handleSync}
                      disabled={syncing}
                    >
                      {syncing ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <RefreshCw className="w-4 h-4 mr-2" />
                      )}
                      Sync
                    </Button>
                  </CardContent>
                </Card>

                {/* Translation Status */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Globe className="w-4 h-4" />
                      Translations
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {SUPPORTED_LOCALES.map((locale) => {
                        const hasTitle = title[locale]?.trim()
                        const hasDesc = description[locale]?.trim()
                        const complete = hasTitle && hasDesc
                        const partial = hasTitle || hasDesc
                        return (
                          <div key={locale} className="flex items-center justify-between text-sm">
                            <span className="flex items-center gap-2">
                              <span>{LOCALE_FLAGS[locale]}</span>
                              <span className="uppercase text-xs font-medium">{locale}</span>
                            </span>
                            <Badge
                              variant={complete ? "default" : partial ? "secondary" : "outline"}
                              className="text-[10px]"
                            >
                              {complete ? "Complete" : partial ? "Partial" : "Missing"}
                            </Badge>
                          </div>
                        )
                      })}
                    </div>
                  </CardContent>
                </Card>

                {/* Quick Stats */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Activity Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Status:</span>
                        <Badge variant={status === "published" ? "default" : "secondary"}>
                          {status === "published" ? "Published" : "Draft"}
                        </Badge>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Category:</span>
                        <span className="font-medium">{categoryOptions.find(c => c.value === category)?.label}</span>
                      </div>
                      {participants > 0 && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Participants:</span>
                          <span className="font-medium">{participants}</span>
                        </div>
                      )}
                      {gallery.length > 0 && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Gallery:</span>
                          <span className="font-medium">{gallery.length} images</span>
                        </div>
                      )}
                      {attachments.length > 0 && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Attachments:</span>
                          <span className="font-medium">{attachments.length} files</span>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* Media Tab */}
          <TabsContent value="media" className="mt-6 space-y-6">
            <div className="grid gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Cover Image</CardTitle>
                  <p className="text-sm text-muted-foreground">Featured image for the activity</p>
                </CardHeader>
                <CardContent className="space-y-4">
                  {coverImagePreview ? (
                    <div className="relative aspect-video w-full bg-muted rounded-lg overflow-hidden">
                      <Image
                        src={coverImagePreview}
                        alt="Cover preview"
                        fill
                        className="object-cover"
                      />
                      <Button
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2"
                        onClick={() => {
                          setCoverImage("")
                          setCoverImagePreview("")
                        }}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center aspect-video w-full bg-muted rounded-lg border-2 border-dashed border-border cursor-pointer hover:border-primary transition-colors">
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleImageUpload}
                        disabled={uploading}
                      />
                      {uploading ? (
                        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                      ) : (
                        <>
                          <Upload className="w-8 h-8 text-muted-foreground mb-2" />
                          <span className="text-sm text-muted-foreground">Upload cover image</span>
                          <span className="text-xs text-muted-foreground mt-1">JPG, PNG up to 5MB</span>
                        </>
                      )}
                    </label>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Photo Gallery</CardTitle>
                  <p className="text-sm text-muted-foreground">Upload multiple images from the event</p>
                </CardHeader>
                <CardContent className="space-y-4">
                  {galleryPreview.length > 0 && (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                      {galleryPreview.map((url, idx) => (
                        <div key={idx} className="relative aspect-square bg-muted rounded-lg overflow-hidden group">
                          <Image
                            src={url}
                            alt={`Gallery ${idx + 1}`}
                            fill
                            className="object-cover"
                          />
                          <Button
                            variant="destructive"
                            size="icon"
                            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => removeGalleryImage(idx)}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                  <label className="flex flex-col items-center justify-center aspect-video w-full bg-muted rounded-lg border-2 border-dashed border-border cursor-pointer hover:border-primary transition-colors">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleGalleryImageUpload}
                      disabled={uploading}
                    />
                    {uploading ? (
                      <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                    ) : (
                      <>
                        <Upload className="w-8 h-8 text-muted-foreground mb-2" />
                        <span className="text-sm text-muted-foreground">Add images to gallery</span>
                        <span className="text-xs text-muted-foreground mt-1">{galleryPreview.length} image(s) added</span>
                      </>
                    )}
                  </label>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Attachments Tab */}
          <TabsContent value="attachments" className="mt-6 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="w-5 h-5" />
                  Document Attachments
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Upload documents per language. Each attachment can be tagged with a language so users see the correct version.
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Existing attachments grouped by language */}
                {attachments.length > 0 && (
                  <div className="space-y-3">
                    {/* Group header showing counts per language */}
                    <div className="flex flex-wrap gap-2 pb-2">
                      {["all", ...SUPPORTED_LOCALES as unknown as string[]].map((lang) => {
                        const count = lang === "all"
                          ? attachments.filter((a) => !a.language).length
                          : attachments.filter((a) => a.language === lang).length
                        if (count === 0 && lang !== "all") return null
                        return (
                          <Badge key={lang} variant="secondary" className="text-xs">
                            {lang === "all" ? "General" : `${LOCALE_FLAGS[lang]} ${lang.toUpperCase()}`}: {count}
                          </Badge>
                        )
                      })}
                    </div>

                    {attachments.map((att, idx) => (
                      <div key={idx} className="flex items-center gap-3 p-3 bg-muted rounded-lg hover:bg-muted/80 transition-colors">
                        {/* Language badge */}
                        <div className="shrink-0 w-16 text-center">
                          {att.language ? (
                            <Badge variant="outline" className="text-xs">
                              {LOCALE_FLAGS[att.language]} {att.language.toUpperCase()}
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="text-xs">
                              All
                            </Badge>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm">{att.title}</p>
                          <p className="text-xs text-muted-foreground truncate">{att.storagePath}</p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="shrink-0"
                          onClick={() => removeAttachment(idx)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="border-t pt-4 mt-4">
                  <h4 className="text-sm font-medium mb-3">Add New Attachment</h4>
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <Label htmlFor="attTitle">Document Title</Label>
                        <Input
                          id="attTitle"
                          placeholder="e.g., Program PDF, Meeting Minutes"
                          value={newAttachmentTitle}
                          onChange={(e) => setNewAttachmentTitle(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="attLang">Language</Label>
                        <Select value={newAttachmentLang} onValueChange={setNewAttachmentLang}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Languages (General)</SelectItem>
                            {SUPPORTED_LOCALES.map((locale) => (
                              <SelectItem key={locale} value={locale}>
                                {LOCALE_FLAGS[locale]} {LOCALE_NAMES[locale]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Upload File</Label>
                      <div className="flex items-end gap-2">
                        <div className="flex-1">
                          <Input
                            placeholder="File will be uploaded to Firebase Storage"
                            value={newAttachmentStoragePath}
                            onChange={(e) => setNewAttachmentStoragePath(e.target.value)}
                            disabled
                          />
                        </div>
                        <label className="cursor-pointer">
                          <input
                            type="file"
                            className="hidden"
                            onChange={handleAttachmentUpload}
                            disabled={uploadingAttachment}
                          />
                          <Button
                            type="button"
                            variant="outline"
                            disabled={uploadingAttachment}
                            asChild
                          >
                            <span>
                              {uploadingAttachment ? (
                                <>
                                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                  Uploading...
                                </>
                              ) : (
                                <>
                                  <Upload className="w-4 h-4 mr-2" />
                                  Choose File
                                </>
                              )}
                            </span>
                          </Button>
                        </label>
                      </div>
                    </div>

                    <Button
                      onClick={addAttachment}
                      disabled={!newAttachmentTitle.trim() || !newAttachmentStoragePath.trim()}
                      className="w-full"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add Attachment
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {!isNew && (
            <TabsContent value="history" className="mt-6">
              <DocumentHistory
                targetType="projectActivity"
                targetId={id}
                canRevert={true}
                onReverted={fetchActivity}
              />
            </TabsContent>
          )}
        </Tabs>
      </div>
    </div>
  )
}
