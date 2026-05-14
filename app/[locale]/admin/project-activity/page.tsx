"use client"

import { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import Image from "next/image"
import { Plus, Search, Edit, Trash2, Loader2, Calendar, MapPin } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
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
import { adminApi, type ProjectActivity } from "@/lib/api-client"
import type { ProjectActivityCategory } from "@/lib/types"
import { format } from "date-fns"
import { ContentViewTracker } from "@/components/content-view-tracker"

const categoryLabels: Record<ProjectActivityCategory, string> = {
  tpm: "TPM",
  "material-development": "Material Development",
  "testing-phase": "Testing Phase",
  "multiplier-event": "Multiplier Event",
  dissemination: "Dissemination",
  "training-workshop": "Training Workshop",
  seminar: "Seminar",
}

// Helper to get string value from potentially localized field
const getStringValue = (value: string | Record<string, string> | undefined, fallback = ""): string => {
  if (!value) return fallback
  if (typeof value === "string") return value
  return value.en || Object.values(value)[0] || fallback
}

export default function AdminProjectActivityPage() {
  const [activities, setActivities] = useState<ProjectActivity[]>([])
  const [filteredActivities, setFilteredActivities] = useState<ProjectActivity[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [categoryFilter, setCategoryFilter] = useState<string>("all")
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  const fetchActivities = useCallback(async () => {
    try {
      setLoading(true)
      const data = await adminApi.activities.list()
      setActivities(data)
      setFilteredActivities(data)
    } catch (error) {
      console.error("Error fetching activities:", error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchActivities()
  }, [fetchActivities])

  useEffect(() => {
    let filtered = activities

    if (searchQuery) {
      filtered = filtered.filter((a) => {
        const title = getStringValue(a.title)
        const desc = getStringValue(a.description)
        const query = searchQuery.toLowerCase()
        return title.toLowerCase().includes(query) || desc.toLowerCase().includes(query)
      })
    }

    if (categoryFilter !== "all") {
      filtered = filtered.filter((a) => a.category === categoryFilter)
    }

    setFilteredActivities(filtered)
  }, [searchQuery, categoryFilter, activities])

  const handleDelete = async () => {
    if (!deleteId) return

    setDeleting(true)
    try {
      await adminApi.activities.delete(deleteId)
      setActivities((prev) => prev.filter((a) => a.id !== deleteId))
      setDeleteId(null)
    } catch (error) {
      console.error("Error deleting activity:", error)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <ContentViewTracker contentId="admin-project-activity-list" contentType="admin_page" />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Project Activity</h1>
          <p className="text-muted-foreground">Manage project activities, meetings, and studies</p>
        </div>
        <Button asChild>
          <Link href="/admin/project-activity/new">
            <Plus className="w-4 h-4 mr-2" />
            Add Activity
          </Link>
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search activities..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {Object.entries(categoryLabels).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Activities List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : filteredActivities.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">
              {searchQuery || categoryFilter !== "all"
                ? "No activities found matching your filters."
                : "No activities yet. Add your first activity."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredActivities.map((activity) => (
            <Card key={activity.id} className="border-border/50 overflow-hidden">
              <div className="flex">
                {activity.coverImage && (
                  <div className="relative w-32 h-32 shrink-0 hidden sm:block">
                    <Image
                      src={activity.coverImage}
                      alt={getStringValue(activity.title)}
                      fill
                      className="object-cover"
                    />
                  </div>
                )}
                <div className="flex-1 p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <CardTitle className="text-lg">{getStringValue(activity.title)}</CardTitle>
                        <Badge variant="outline">
                          {activity.category ? categoryLabels[activity.category as ProjectActivityCategory] || activity.category : ""}
                        </Badge>
                        <Badge variant={activity.status === "published" ? "default" : "secondary"}>
                          {activity.status}
                        </Badge>
                        {activity.underDevelopment && (
                          <Badge variant="secondary" className="bg-yellow-100 text-yellow-700">
                            Under Development
                          </Badge>
                        )}
                      </div>
                      <p className="text-muted-foreground text-sm mt-1 line-clamp-2">
                        {getStringValue(activity.description)}
                      </p>
                      <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                        {activity.date && (
                          <div className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {format(activity.date, "MMM d, yyyy")}
                          </div>
                        )}
                        {activity.location && (
                          <div className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            {activity.location}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 ml-4">
                      <Button variant="ghost" size="icon" asChild>
                        <Link href={`/admin/project-activity/${activity.id}`}>
                          <Edit className="w-4 h-4" />
                        </Link>
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => setDeleteId(activity.id)}>
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Activity</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this activity? This action cannot be undone.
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
