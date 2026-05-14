"use client"

import { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import { Search, MoreHorizontal, Edit, Trash2, Download as DownloadIcon, Upload, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { adminApi, type Download as DownloadType } from "@/lib/api-client"
import { ContentViewTracker } from "@/components/content-view-tracker"

// Helper to get string value from potentially localized field
const getStringValue = (value: string | Record<string, string> | undefined, fallback = ""): string => {
  if (!value) return fallback
  if (typeof value === "string") return value
  return value.en || Object.values(value)[0] || fallback
}

export default function AdminDownloadsPage() {
  const [downloads, setDownloads] = useState<DownloadType[]>([])
  const [filteredDownloads, setFilteredDownloads] = useState<DownloadType[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  const fetchDownloads = useCallback(async () => {
    try {
      setLoading(true)
      const data = await adminApi.downloads.list()
      setDownloads(data)
      setFilteredDownloads(data)
    } catch (error) {
      console.error("Error fetching downloads:", error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDownloads()
  }, [fetchDownloads])

  useEffect(() => {
    let filtered = downloads

    if (searchQuery) {
      filtered = filtered.filter((d) => {
        const title = getStringValue(d.title)
        return title.toLowerCase().includes(searchQuery.toLowerCase())
      })
    }

    if (categoryFilter !== "all") {
      filtered = filtered.filter((d) => d.category?.toLowerCase() === categoryFilter)
    }

    setFilteredDownloads(filtered)
  }, [searchQuery, categoryFilter, downloads])

  const handleDelete = async () => {
    if (!deleteId) return

    setDeleting(true)
    try {
      await adminApi.downloads.delete(deleteId)
      setDownloads((prev) => prev.filter((d) => d.id !== deleteId))
      setDeleteId(null)
    } catch (error) {
      console.error("Error deleting download:", error)
    } finally {
      setDeleting(false)
    }
  }

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return "N/A"
    const mb = bytes / (1024 * 1024)
    return mb >= 1 ? `${mb.toFixed(1)} MB` : `${(bytes / 1024).toFixed(1)} KB`
  }

  return (
    <div className="space-y-6">
      <ContentViewTracker contentId="admin-downloads-list" contentType="admin_page" />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Downloads</h1>
          <p className="text-muted-foreground">Manage downloadable files and resources</p>
        </div>
        <Button asChild>
          <Link href="/admin/downloads/new">
            <Upload className="mr-2 w-4 h-4" />
            Upload File
          </Link>
        </Button>
      </div>

      <Card className="border-border/50">
        <CardHeader>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search downloads..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="flyer">Flyers</SelectItem>
                <SelectItem value="book">Books</SelectItem>
                <SelectItem value="newsletter">Newsletters</SelectItem>
                <SelectItem value="seminar">Seminars</SelectItem>
                <SelectItem value="video">Videos</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : filteredDownloads.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              {searchQuery || categoryFilter !== "all"
                ? "No downloads found matching your filters."
                : "No downloads yet. Upload your first file."}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Language</TableHead>
                  <TableHead>Size</TableHead>
                  <TableHead>Downloads</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredDownloads.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <DownloadIcon className="w-4 h-4 text-primary shrink-0" />
                        <span className="font-medium">{getStringValue(item.title)}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{item.category || "Other"}</Badge>
                    </TableCell>
                    <TableCell>English</TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatFileSize(item.fileSize)}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {(item.downloadCount || 0).toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <Badge variant={item.status === "published" ? "default" : "secondary"}>
                        {item.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="w-4 h-4" />
                            <span className="sr-only">Actions</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link href={`/admin/downloads/${item.id}`}>
                              <Edit className="mr-2 w-4 h-4" />
                              Edit
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-destructive"
                            onClick={() => setDeleteId(item.id)}
                          >
                            <Trash2 className="mr-2 w-4 h-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Download</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this download? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={deleting}>
              {deleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
