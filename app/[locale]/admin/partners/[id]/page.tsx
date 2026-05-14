"use client"

import { useState, useEffect, use } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { ArrowLeft, Save, Loader2, Upload, X, History } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Checkbox } from "@/components/ui/checkbox"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ref, uploadBytes, getDownloadURL } from "firebase/storage"
import { storage } from "@/lib/client"
import type { PartnerTag } from "@/lib/types"
import { ContentViewTracker } from "@/components/content-view-tracker"
import { DocumentHistory } from "@/components/admin/document-history"
import {
  LocalizedTextField,
  type LocaleOption,
  type LocalizedValue,
} from "@/components/admin/localized-text-field"

const SUPPORTED_LOCALES: LocaleOption[] = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "de", label: "Deutsch", flag: "🇩🇪" },
  { code: "it", label: "Italiano", flag: "🇮🇹" },
  { code: "tr", label: "Türkçe", flag: "🇹🇷" },
]
const emptyLocalizedText = (): LocalizedValue => ({ en: "", de: "", it: "", tr: "" })

function coerceLocalizedText(value: unknown): LocalizedValue {
  const base = emptyLocalizedText()
  if (!value) return base
  if (typeof value === "string") {
    // Legacy plain-string description — treat as English
    return { ...base, en: value }
  }
  if (typeof value === "object") {
    const v = value as Record<string, unknown>
    for (const loc of SUPPORTED_LOCALES) {
      if (typeof v[loc.code] === "string") base[loc.code] = v[loc.code] as string
    }
  }
  return base
}

const availableTags: { value: PartnerTag; label: string }[] = [
  { value: "coordinator", label: "Coordinator (Lead Partner)" },
  { value: "partner", label: "Partner" },
  { value: "ngo", label: "NGO" },
  { value: "education", label: "Education" },
  { value: "company", label: "Company" },
  { value: "consulting", label: "Consulting" },
]

interface PageProps {
  params: Promise<{ id: string }>
}

export default function EditPartnerPage({ params }: PageProps) {
  const { id } = use(params)
  const isNew = id === "new"
  const router = useRouter()

  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState("details")

  const [name, setName] = useState("")
  const [description, setDescription] = useState<LocalizedValue>(emptyLocalizedText())
  const [website, setWebsite] = useState("")
  const [logoPath, setLogoPath] = useState("")
  const [logoPreview, setLogoPreview] = useState("")
  const [logoPathLight, setLogoPathLight] = useState("")
  const [logoPreviewLight, setLogoPreviewLight] = useState("")
  const [logoPathDark, setLogoPathDark] = useState("")
  const [logoPreviewDark, setLogoPreviewDark] = useState("")
  const [uploadingLight, setUploadingLight] = useState(false)
  const [uploadingDark, setUploadingDark] = useState(false)
  const [tags, setTags] = useState<PartnerTag[]>([])
  const [order, setOrder] = useState(0)
  const [status, setStatus] = useState<"draft" | "published">("draft")

  useEffect(() => {
    if (!isNew) {
      fetchPartner()
    }
  }, [id, isNew])

  // Helper to get Firebase download URL from storage path or return URL if already absolute
  const getFirebaseUrl = async (path: string | undefined): Promise<string> => {
    if (!path) return ""

    // Already a valid URL
    if (path.startsWith("http://") || path.startsWith("https://")) {
      return path
    }

    // Legacy storage path - fetch download URL from Firebase
    try {
      const storageRef = ref(storage, path)
      const url = await getDownloadURL(storageRef)
      return url
    } catch (error) {
      console.error(`Error getting download URL for ${path}:`, error)
      return ""
    }
  }

  const fetchPartner = async () => {
    try {
      const res = await fetch(`/api/admin/partners/${id}`)
      if (!res.ok) throw new Error("Failed to fetch partner")

      const data = await res.json()
      const partner = data.partner

      setName(partner.name)
      setDescription(coerceLocalizedText(partner.description))
      setWebsite(partner.website || "")
      setLogoPath(partner.logoPath || "")
      setLogoPreview(partner.logoPath || "")

      // Handle both legacy storage paths and new download URLs
      const lightUrl = await getFirebaseUrl(partner.logoPathLight)
      const darkUrl = await getFirebaseUrl(partner.logoPathDark)

      setLogoPathLight(partner.logoPathLight || "")
      setLogoPreviewLight(lightUrl)
      setLogoPathDark(partner.logoPathDark || "")
      setLogoPreviewDark(darkUrl)

      setTags(partner.tags || [])
      setOrder(partner.order || 0)
      setStatus(partner.status)
    } catch (error) {
      console.error("Error fetching partner:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleLogoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    mode: 'light' | 'dark'
  ) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (mode === 'light') setUploadingLight(true)
    else setUploadingDark(true)

    try {
      const fileName = `${Date.now()}-${mode}-${file.name}`
      const storageRef = ref(storage, `partners/${fileName}`)
      await uploadBytes(storageRef, file)
      const url = await getDownloadURL(storageRef)

      // Store the download URL directly (not the storage path)
      if (mode === 'light') {
        setLogoPathLight(url)
        setLogoPreviewLight(url)
      } else {
        setLogoPathDark(url)
        setLogoPreviewDark(url)
      }
    } catch (error) {
      console.error(`Error uploading ${mode} logo:`, error)
    } finally {
      if (mode === 'light') setUploadingLight(false)
      else setUploadingDark(false)
    }
  }

  const handleTagToggle = (tag: PartnerTag) => {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    )
  }

  const handleSave = async () => {
    if (!name.trim()) return

    setSaving(true)
    try {
      const data = {
        name,
        description,
        website: website || null,
        logoPath: logoPath || null,
        logoPathLight: logoPathLight || null,
        logoPathDark: logoPathDark || null,
        tags,
        order,
        status,
      }

      if (isNew) {
        const res = await fetch("/api/admin/partners", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data)
        })
        if (!res.ok) throw new Error("Failed to create partner")
      } else {
        const res = await fetch(`/api/admin/partners/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data)
        })
        if (!res.ok) throw new Error("Failed to update partner")
      }

      router.push("/admin/partners")
    } catch (error) {
      console.error("Error saving partner:", error)
    } finally {
      setSaving(false)
    }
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
      <ContentViewTracker contentId={`admin-partner-detail-${id}`} contentType="admin_page" />
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/admin/partners">
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            {isNew ? "Add Partner" : "Edit Partner"}
          </h1>
          <p className="text-muted-foreground">
            {isNew ? "Create a new consortium partner" : "Update partner details"}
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
                  <CardTitle>Partner Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Name *</Label>
                    <Input
                      id="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Partner organization name"
                    />
                  </div>

                  <LocalizedTextField
                    label="Description"
                    description="Write the partner description in every supported language. English is the reference — other locales display a length ratio so you can spot missing translations."
                    locales={SUPPORTED_LOCALES}
                    value={description}
                    onChange={setDescription}
                    primaryLocale="en"
                    partialThreshold={40}
                    rows={6}
                  />

                  <div className="space-y-2">
                    <Label htmlFor="website">Website URL</Label>
                    <Input
                      id="website"
                      type="url"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      placeholder="https://example.com"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Tags</Label>
                    <div className="flex flex-wrap gap-3">
                      {availableTags.map((tag) => (
                        <label
                          key={tag.value}
                          className="flex items-center gap-2 cursor-pointer"
                        >
                          <Checkbox
                            checked={tags.includes(tag.value)}
                            onCheckedChange={() => handleTagToggle(tag.value)}
                          />
                          <span className="text-sm">{tag.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Partner Logos</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Light Mode Logo */}
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full bg-white border"></span>
                      Light Mode Logo
                    </Label>
                    <p className="text-xs text-muted-foreground mb-2">
                      Used on light backgrounds
                    </p>
                    {logoPreviewLight ? (
                      <div className="relative w-32 h-32 bg-white border rounded-lg overflow-hidden">
                        <Image
                          src={logoPreviewLight}
                          alt="Light mode logo preview"
                          fill
                          className="object-contain p-2"
                        />
                        <Button
                          variant="destructive"
                          size="icon"
                          className="absolute top-1 right-1 w-6 h-6"
                          onClick={() => {
                            setLogoPathLight("")
                            setLogoPreviewLight("")
                          }}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center w-32 h-32 bg-white border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary transition-colors">
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleLogoUpload(e, 'light')}
                          disabled={uploadingLight}
                        />
                        {uploadingLight ? (
                          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                        ) : (
                          <>
                            <Upload className="w-6 h-6 text-muted-foreground mb-2" />
                            <span className="text-xs text-muted-foreground">Upload</span>
                          </>
                        )}
                      </label>
                    )}
                  </div>

                  {/* Dark Mode Logo */}
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full bg-gray-900 border"></span>
                      Dark Mode Logo
                    </Label>
                    <p className="text-xs text-muted-foreground mb-2">
                      Used on dark backgrounds
                    </p>
                    {logoPreviewDark ? (
                      <div className="relative w-32 h-32 bg-gray-900 border rounded-lg overflow-hidden">
                        <Image
                          src={logoPreviewDark}
                          alt="Dark mode logo preview"
                          fill
                          className="object-contain p-2"
                        />
                        <Button
                          variant="destructive"
                          size="icon"
                          className="absolute top-1 right-1 w-6 h-6"
                          onClick={() => {
                            setLogoPathDark("")
                            setLogoPreviewDark("")
                          }}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center w-32 h-32 bg-gray-900 border-2 border-dashed border-gray-700 rounded-lg cursor-pointer hover:border-primary transition-colors">
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleLogoUpload(e, 'dark')}
                          disabled={uploadingDark}
                        />
                        {uploadingDark ? (
                          <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                        ) : (
                          <>
                            <Upload className="w-6 h-6 text-gray-400 mb-2" />
                            <span className="text-xs text-gray-400">Upload</span>
                          </>
                        )}
                      </label>
                    )}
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

                  <div className="space-y-2">
                    <Label htmlFor="order">Display Order</Label>
                    <Input
                      id="order"
                      type="number"
                      value={order}
                      onChange={(e) => setOrder(Number(e.target.value))}
                      min={0}
                    />
                  </div>

                  <Button
                    onClick={handleSave}
                    disabled={saving || !name.trim()}
                    className="w-full"
                  >
                    {saving ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                      <Save className="w-4 h-4 mr-2" />
                    )}
                    {isNew ? "Create Partner" : "Save Changes"}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {!isNew && (
          <TabsContent value="history" className="mt-6">
            <DocumentHistory
              targetType="partner"
              targetId={id}
              canRevert={true}
              onReverted={fetchPartner}
            />
          </TabsContent>
        )}
      </Tabs>
    </div>
  )
}
