"use client"

import { useState, useEffect, useCallback } from "react"
import { History, Filter, RefreshCw, ExternalLink } from "lucide-react"
import Link from "next/link"
import { format } from "date-fns"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2, User, Clock, FileText } from "lucide-react"
import type { Revision, RevisionTargetType, RevisionAction } from "@/lib/types"

const targetTypeLabels: Record<RevisionTargetType, string> = {

  projectActivity: "Activity",
  download: "Download",
  publication: "Publication",
  partner: "Partner",
  siteSetting: "Settings",
  event: "Event",
  i18nLocale: "Translation",
  sitePage: "Page"
}

const actionColors: Record<string, string> = {
  create: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  update: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  delete: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  publish: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  unpublish: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  revert: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
}

export default function AdminHistoryPage() {
  const [revisions, setRevisions] = useState<Revision[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // Filters
  const [targetTypeFilter, setTargetTypeFilter] = useState<string>("all")
  const [actionFilter, setActionFilter] = useState<string>("all")

  const fetchRevisions = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      
      const params = new URLSearchParams()
      params.set("limit", "100")
      if (targetTypeFilter !== "all") params.set("targetType", targetTypeFilter)
      if (actionFilter !== "all") params.set("action", actionFilter)
      
      const res = await fetch(`/api/admin/revisions?${params.toString()}`)
      if (!res.ok) throw new Error("Failed to fetch revisions")
      
      const data = await res.json()
      setRevisions(data.revisions || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error")
    } finally {
      setLoading(false)
    }
  }, [targetTypeFilter, actionFilter])

  useEffect(() => {
    fetchRevisions()
  }, [fetchRevisions])

  const getEditLink = (revision: Revision): string => {
    const basePaths: Record<RevisionTargetType, string> = {

      projectActivity: "/admin/project-activity",
      download: "/admin/downloads",
      publication: "/admin/publications",
      partner: "/admin/partners",
      siteSetting: "/admin/settings",
      event: "/admin/events",
      i18nLocale: "/admin/i18n",
      sitePage: "/admin/pages"
    }
    const base = basePaths[revision.targetType] || "/admin"
    return `${base}/${revision.targetId}`
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
            <History className="w-8 h-8" />
            Change History
          </h1>
          <p className="text-muted-foreground">
            View all content changes across the CMS
          </p>
        </div>
        <Button onClick={fetchRevisions} variant="outline" disabled={loading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Filter className="w-4 h-4" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            <div className="w-48">
              <label className="text-sm text-muted-foreground mb-1 block">Content Type</label>
              <Select value={targetTypeFilter} onValueChange={setTargetTypeFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  {Object.entries(targetTypeLabels).map(([value, label]) => (
                    <SelectItem key={value} value={value}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-48">
              <label className="text-sm text-muted-foreground mb-1 block">Action</label>
              <Select value={actionFilter} onValueChange={setActionFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Actions</SelectItem>
                  <SelectItem value="create">Create</SelectItem>
                  <SelectItem value="update">Update</SelectItem>
                  <SelectItem value="delete">Delete</SelectItem>
                  <SelectItem value="publish">Publish</SelectItem>
                  <SelectItem value="unpublish">Unpublish</SelectItem>
                  <SelectItem value="revert">Revert</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      {loading ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Loader2 className="w-8 h-8 mx-auto animate-spin text-primary" />
            <p className="mt-2 text-muted-foreground">Loading revisions...</p>
          </CardContent>
        </Card>
      ) : error ? (
        <Card>
          <CardContent className="py-12 text-center text-destructive">
            <p>{error}</p>
            <Button onClick={fetchRevisions} variant="outline" className="mt-4">
              Try Again
            </Button>
          </CardContent>
        </Card>
      ) : revisions.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <History className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
            <p className="text-muted-foreground">No revisions found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {revisions.map((revision) => (
            <Card key={revision.id} className="hover:border-primary/50 transition-colors">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-2">
                      <Badge variant="outline">
                        {targetTypeLabels[revision.targetType]}
                      </Badge>
                      <Badge className={actionColors[revision.action]}>
                        {revision.action}
                      </Badge>
                      {revision.revertOfRevisionId && (
                        <Badge variant="secondary" className="text-xs">
                          Revert
                        </Badge>
                      )}
                    </div>
                    <p className="font-medium">{revision.message}</p>
                    <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <User className="w-3.5 h-3.5" />
                        {revision.actorEmail}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {format(new Date(revision.timestamp), "MMM d, yyyy HH:mm")}
                      </span>
                    </div>
                    {revision.changeSummary && revision.changeSummary.length > 0 && (
                      <div className="mt-2 text-sm text-muted-foreground">
                        {revision.changeSummary.slice(0, 2).join(" • ")}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/admin/history/${revision.id}`}>
                        <FileText className="w-4 h-4 mr-1" />
                        View Diff
                      </Link>
                    </Button>
                    {revision.action !== "delete" && (
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={getEditLink(revision)}>
                          <ExternalLink className="w-4 h-4 mr-1" />
                          Edit
                        </Link>
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
