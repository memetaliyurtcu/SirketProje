"use client"

import { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import { Plus, Search, Edit, Trash2, ExternalLink, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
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
import { adminApi, type Partner } from "@/lib/api-client"
import { ContentViewTracker } from "@/components/content-view-tracker"

const tagColors: Record<string, string> = {
  university: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  company: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  consulting: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  research: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
}

// Helper to get string value from potentially localized field
const getStringValue = (value: string | Record<string, string> | undefined, fallback = ""): string => {
  if (!value) return fallback
  if (typeof value === "string") return value
  return value.en || Object.values(value)[0] || fallback
}

export default function AdminPartnersPage() {
  const [partners, setPartners] = useState<Partner[]>([])
  const [filteredPartners, setFilteredPartners] = useState<Partner[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  const fetchPartners = useCallback(async () => {
    try {
      setLoading(true)
      const data = await adminApi.partners.list()
      setPartners(data)
      setFilteredPartners(data)
    } catch (error) {
      console.error("Error fetching partners:", error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchPartners()
  }, [fetchPartners])

  useEffect(() => {
    if (searchQuery) {
      const filtered = partners.filter((p) => {
        const name = getStringValue(p.name)
        const desc = getStringValue(p.description)
        const query = searchQuery.toLowerCase()
        return name.toLowerCase().includes(query) || desc.toLowerCase().includes(query)
      })
      setFilteredPartners(filtered)
    } else {
      setFilteredPartners(partners)
    }
  }, [searchQuery, partners])

  const handleDelete = async () => {
    if (!deleteId) return

    setDeleting(true)
    try {
      await adminApi.partners.delete(deleteId)
      setPartners((prev) => prev.filter((p) => p.id !== deleteId))
      setDeleteId(null)
    } catch (error) {
      console.error("Error deleting partner:", error)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <ContentViewTracker contentId="admin-partners-list" contentType="admin_page" />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Partners</h1>
          <p className="text-muted-foreground">Manage project consortium partners</p>
        </div>
        <Button asChild>
          <Link href="/admin/partners/new">
            <Plus className="w-4 h-4 mr-2" />
            Add Partner
          </Link>
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search partners..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Partners List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : filteredPartners.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">
              {searchQuery ? "No partners found matching your search." : "No partners yet. Add your first partner."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredPartners.map((partner) => (
            <Card key={partner.id} className="border-border/50">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-lg">{getStringValue(partner.name)}</CardTitle>
                      <Badge variant={partner.status === "published" ? "default" : "secondary"}>
                        {partner.status}
                      </Badge>
                    </div>
                    <p className="text-muted-foreground text-sm mt-1 line-clamp-2">{getStringValue(partner.description)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {partner.website && (
                      <Button variant="ghost" size="icon" asChild>
                        <a href={partner.website} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" asChild>
                      <Link href={`/admin/partners/${partner.id}`}>
                        <Edit className="w-4 h-4" />
                      </Link>
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleteId(partner.id)}>
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-2">
                <div className="flex flex-wrap gap-2">
                  {(partner.tags || []).map((tag) => (
                    <Badge key={tag} variant="secondary" className={tagColors[tag]}>
                      {tag}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Partner</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this partner? This action cannot be undone.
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
