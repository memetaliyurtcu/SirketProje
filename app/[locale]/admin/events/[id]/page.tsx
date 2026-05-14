"use client"

import { useState, useEffect, use } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import dynamic from "next/dynamic"
import { ArrowLeft, Save, Loader2, Eye, X, Plus, Trash2, History } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ContentViewTracker } from "@/components/content-view-tracker"
import { DocumentHistory } from "@/components/admin/document-history"

const QuillEditor = dynamic(() => import("@/components/quill-editor"), {
  ssr: false,
  loading: () => <div className="h-[200px] bg-muted animate-pulse rounded-lg" />
})

interface PageProps {
  params: Promise<{ id: string }>
}

const categories = ["Conference", "Workshop", "Field Day", "Webinar", "Meeting", "Seminar", "Other"]

function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
}

export default function EditEventPage({ params }: PageProps) {
  const { id } = use(params)
  const router = useRouter()
  const isNew = id === "new"

  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState("details")

  // Form fields
  const [title, setTitle] = useState("")
  const [slug, setSlug] = useState("")
  const [description, setDescription] = useState("")
  const [category, setCategory] = useState("Conference")
  const [date, setDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [location, setLocation] = useState("")
  const [coverImage, setCoverImage] = useState("")
  const [status, setStatus] = useState<"draft" | "published">("draft")
  const [featured, setFeatured] = useState(false)
  const [content, setContent] = useState("")
  const [gallery, setGallery] = useState<string[]>([])

  useEffect(() => {
    if (!isNew) {
      fetchEvent()
    }
  }, [id, isNew])

  const fetchEvent = async () => {
    try {
      const res = await fetch(`/api/admin/events/${id}`)
      if (!res.ok) throw new Error("Failed to fetch event")

      const data = await res.json()
      const event = data.event

      setTitle(event.title || "")
      setSlug(event.slug || "")
      setDescription(event.description || "")
      setCategory(event.category || "Conference")
      setDate(event.date?.split("T")[0] || "")
      setEndDate(event.endDate?.split("T")[0] || "")
      setLocation(event.location || "")
      setCoverImage(event.coverImage || "")
      setStatus(event.status || "draft")
      setFeatured(event.featured || false)
      setContent(event.content || "")
      setGallery(event.gallery || [])
    } catch (error) {
      console.error("Error fetching event:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleTitleChange = (value: string) => {
    setTitle(value)
    if (isNew || !slug) {
      setSlug(generateSlug(value))
    }
  }

  const handleSave = async () => {
    if (!title || !date) return

    setSaving(true)
    try {
      const data = {
        title,
        slug: slug || generateSlug(title),
        description,
        category,
        date,
        endDate: endDate || null,
        location,
        coverImage: coverImage || null,
        status,
        featured,
        gallery: gallery.filter(Boolean),
        content,
      }

      if (isNew) {
        const res = await fetch("/api/admin/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data)
        })
        if (!res.ok) throw new Error("Failed to create event")
      } else {
        const res = await fetch(`/api/admin/events/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data)
        })
        if (!res.ok) throw new Error("Failed to update event")
      }

      router.push("/admin/events")
    } catch (error) {
      console.error("Error saving event:", error)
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
      <ContentViewTracker contentId={`admin-event-detail-${id}`} contentType="admin_page" />
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/admin/events">
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              {isNew ? "New Event" : "Edit Event"}
            </h1>
            <p className="text-muted-foreground">{isNew ? "Create a new event" : title}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {!isNew && slug && (
            <Button asChild variant="outline">
              <Link href={`/events/${slug}`} target="_blank">
                <Eye className="mr-2 w-4 h-4" />
                View
              </Link>
            </Button>
          )}
          <Button onClick={handleSave} disabled={saving || !title || !date}>
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            {isNew ? "Create" : "Save"}
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="content">Content</TabsTrigger>
          <TabsTrigger value="gallery">Gallery</TabsTrigger>
          {!isNew && (
            <TabsTrigger value="history" className="flex items-center gap-1">
              <History className="w-4 h-4" />
              History
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="details" className="mt-6">
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Event Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Title *</Label>
                    <Input
                      id="title"
                      value={title}
                      onChange={(e) => handleTitleChange(e.target.value)}
                      placeholder="Event title"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="slug">Slug</Label>
                    <Input
                      id="slug"
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      placeholder="event-slug"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Brief description of the event"
                      rows={4}
                    />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="category">Category</Label>
                      <Select value={category} onValueChange={setCategory}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((cat) => (
                            <SelectItem key={cat} value={cat}>
                              {cat}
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
                        placeholder="Event location or 'Online'"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="date">Start Date *</Label>
                      <Input
                        id="date"
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="endDate">End Date (optional)</Label>
                      <Input
                        id="endDate"
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Cover Image</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {coverImage ? (
                    <div className="relative aspect-video rounded-lg overflow-hidden bg-muted">
                      <img
                        src={coverImage}
                        alt="Cover preview"
                        className="w-full h-full object-cover"
                      />
                      <Button
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2"
                        onClick={() => setCoverImage("")}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center h-40 bg-muted rounded-lg border-2 border-dashed border-border cursor-pointer hover:border-primary transition-colors">
                      <input
                        type="file"
                        className="hidden"
                        accept="image/*"
                        onChange={async (e) => {
                          const file = e.target.files?.[0]
                          if (!file) return
                          try {
                            const { ref, uploadBytes, getDownloadURL } = await import("firebase/storage")
                            const { storage } = await import("@/lib/client")
                            const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`
                            const storageRef = ref(storage, `public/events/${safeName}`)
                            await uploadBytes(storageRef, file)
                            const url = await getDownloadURL(storageRef)
                            setCoverImage(url)
                          } catch (error) {
                            console.error("Error uploading image:", error)
                          }
                        }}
                      />
                      <Plus className="w-8 h-8 text-muted-foreground mb-2" />
                      <span className="text-sm text-muted-foreground">
                        Click to upload cover image
                      </span>
                    </label>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Publish Settings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Published</Label>
                      <p className="text-xs text-muted-foreground">Make visible to public</p>
                    </div>
                    <Switch
                      checked={status === "published"}
                      onCheckedChange={(checked) => setStatus(checked ? "published" : "draft")}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Featured</Label>
                      <p className="text-xs text-muted-foreground">Highlight on events page</p>
                    </div>
                    <Switch
                      checked={featured}
                      onCheckedChange={setFeatured}
                    />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="content" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Full Content</CardTitle>
            </CardHeader>
            <CardContent>
              <QuillEditor defaultValue={content} placeholder="Event details..." onChange={setContent} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="gallery" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Gallery</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {gallery.map((url, index) => (
                <div key={index} className="flex gap-2 items-start">
                  <div className="flex-1 space-y-2">
                    <Input
                      value={url}
                      onChange={(e) => {
                        const newGallery = [...gallery]
                        newGallery[index] = e.target.value
                        setGallery(newGallery)
                      }}
                      placeholder="https://example.com/image.jpg"
                    />
                    {url && (
                      <div className="relative h-20 w-32 rounded overflow-hidden bg-muted">
                        <img src={url} alt="Preview" className="h-full w-full object-cover" />
                      </div>
                    )}
                  </div>
                  <Button
                    variant="destructive"
                    size="icon"
                    onClick={() => setGallery(gallery.filter((_, i) => i !== index))}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
              <Button onClick={() => setGallery([...gallery, ""])} variant="outline" className="w-full">
                <Plus className="w-4 h-4 mr-2" />
                Add Image
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {!isNew && (
          <TabsContent value="history" className="mt-6">
            <DocumentHistory
              targetType="event"
              targetId={id}
              canRevert={true}
              onReverted={fetchEvent}
            />
          </TabsContent>
        )}
      </Tabs>
    </div>
  )
}
