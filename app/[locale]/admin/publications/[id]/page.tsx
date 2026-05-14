"use client"

import { useState, useEffect, useRef, use } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import dynamic from "next/dynamic"
import { ArrowLeft, Save, Loader2, History } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { QuillEditorRef } from "@/components/quill-editor"
import { ContentViewTracker } from "@/components/content-view-tracker"
import { DocumentHistory } from "@/components/admin/document-history"

// Dynamic import for Quill to avoid SSR issues
const QuillEditor = dynamic(() => import("@/components/quill-editor"), { ssr: false })

const publicationTypes = [
  "Journal Article",
  "Conference Paper",
  "Book Chapter",
  "Technical Report",
  "Thesis",
  "Working Paper",
  "Other",
]

interface PageProps {
  params: Promise<{ id: string }>
}

export default function EditPublicationPage({ params }: PageProps) {
  const { id } = use(params)
  const isNew = id === "new"
  const router = useRouter()
  const editorRef = useRef<QuillEditorRef>(null)

  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState("details")

  const [title, setTitle] = useState("")
  const [slug, setSlug] = useState("")
  const [abstract, setAbstract] = useState("")
  const [content, setContent] = useState("")
  const [type, setType] = useState("Journal Article")
  const [year, setYear] = useState(new Date().getFullYear().toString())
  const [authors, setAuthors] = useState("")
  const [doi, setDoi] = useState("")
  const [pdfUrl, setPdfUrl] = useState("")
  const [externalUrl, setExternalUrl] = useState("")
  const [keywords, setKeywords] = useState("")
  const [citation, setCitation] = useState("")
  const [status, setStatus] = useState<"draft" | "published">("draft")

  useEffect(() => {
    if (!isNew) {
      fetchPublication()
    }
  }, [id, isNew])

  const fetchPublication = async () => {
    try {
      const res = await fetch(`/api/admin/publications/${id}`)
      if (!res.ok) throw new Error("Failed to fetch publication")

      const data = await res.json()
      const pub = data.publication

      setTitle(pub.title || "")
      setSlug(pub.slug || "")
      setAbstract(pub.abstract || "")
      setContent(pub.content || "")
      setType(pub.type || "Journal Article")
      setYear(pub.year?.toString() || new Date().getFullYear().toString())
      setAuthors(pub.authors?.join(", ") || "")
      setKeywords(pub.keywords?.join(", ") || "")
      setDoi(pub.doi || "")
      setPdfUrl(pub.pdfUrl || "")
      setExternalUrl(pub.externalUrl || "")
      setCitation(pub.citation || "")
      setStatus(pub.status || "draft")
    } catch (error) {
      console.error("Error fetching publication:", error)
    } finally {
      setLoading(false)
    }
  }

  const generateSlug = (text: string) => {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
  }

  const handleSave = async () => {
    if (!title.trim()) return

    setSaving(true)
    try {
      const editorContent = editorRef.current?.getContent() || content

      const data = {
        title,
        slug: slug || generateSlug(title),
        abstract: abstract || null,
        content: editorContent || null,
        type,
        year: parseInt(year) || new Date().getFullYear(),
        authors: authors.split(",").map((a) => a.trim()).filter(Boolean),
        keywords: keywords.split(",").map((k) => k.trim()).filter(Boolean),
        doi: doi || null,
        pdfUrl: pdfUrl || null,
        externalUrl: externalUrl || null,
        citation: citation || null,
        status,
      }

      if (isNew) {
        const res = await fetch("/api/admin/publications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data)
        })
        if (!res.ok) throw new Error("Failed to create publication")
      } else {
        const res = await fetch(`/api/admin/publications/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data)
        })
        if (!res.ok) throw new Error("Failed to update publication")
      }

      router.push("/admin/publications")
    } catch (error) {
      console.error("Error saving publication:", error)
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
      <ContentViewTracker contentId={`admin-publication-detail-${id}`} contentType="admin_page" />
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/admin/publications">
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            {isNew ? "Add Publication" : "Edit Publication"}
          </h1>
          <p className="text-muted-foreground">
            {isNew ? "Create a new research publication" : "Update publication details"}
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="content">Full Content</TabsTrigger>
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
                  <CardTitle>Publication Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Title *</Label>
                    <Input
                      id="title"
                      value={title}
                      onChange={(e) => {
                        setTitle(e.target.value)
                        if (isNew && !slug) {
                          setSlug(generateSlug(e.target.value))
                        }
                      }}
                      placeholder="Publication title"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="slug">URL Slug</Label>
                    <Input
                      id="slug"
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      placeholder="publication-url-slug"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="type">Type</Label>
                      <Select value={type} onValueChange={setType}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {publicationTypes.map((t) => (
                            <SelectItem key={t} value={t}>
                              {t}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="year">Year</Label>
                      <Input
                        id="year"
                        type="number"
                        value={year}
                        onChange={(e) => setYear(e.target.value)}
                        placeholder="2024"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="authors">Authors (comma-separated)</Label>
                    <Input
                      id="authors"
                      value={authors}
                      onChange={(e) => setAuthors(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="keywords">Keywords (comma-separated)</Label>
                    <Input
                      id="keywords"
                      value={keywords}
                      onChange={(e) => setKeywords(e.target.value)}
                      placeholder="precision agriculture, machine learning, yields"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="abstract">Abstract</Label>
                    <Textarea
                      id="abstract"
                      value={abstract}
                      onChange={(e) => setAbstract(e.target.value)}
                      placeholder="Brief summary of the publication"
                      rows={4}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="doi">DOI</Label>
                    <Input
                      id="doi"
                      value={doi}
                      onChange={(e) => setDoi(e.target.value)}
                      placeholder="10.1000/xyz123"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="pdfUrl">PDF URL</Label>
                    <Input
                      id="pdfUrl"
                      value={pdfUrl}
                      onChange={(e) => setPdfUrl(e.target.value)}
                      placeholder="https://example.com/paper.pdf"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="externalUrl">External URL (Publisher)</Label>
                    <Input
                      id="externalUrl"
                      value={externalUrl}
                      onChange={(e) => setExternalUrl(e.target.value)}
                      placeholder="https://journal.com/article"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="citation">Citation Text</Label>
                    <Textarea
                      id="citation"
                      value={citation}
                      onChange={(e) => setCitation(e.target.value)}
                      placeholder="Smith, J. et al. (2024). Title. Journal, Vol(Issue), pp."
                      rows={2}
                    />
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
                    disabled={saving || !title.trim()}
                    className="w-full"
                  >
                    {saving ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                      <Save className="w-4 h-4 mr-2" />
                    )}
                    {isNew ? "Create Publication" : "Save Changes"}
                  </Button>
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
              <QuillEditor
                ref={editorRef}
                defaultValue={content}
                placeholder="Full publication content (optional)"
                onChange={setContent}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {!isNew && (
          <TabsContent value="history" className="mt-6">
            <DocumentHistory
              targetType="publication"
              targetId={id}
              canRevert={true}
              onReverted={fetchPublication}
            />
          </TabsContent>
        )}
      </Tabs>
    </div>
  )
}
