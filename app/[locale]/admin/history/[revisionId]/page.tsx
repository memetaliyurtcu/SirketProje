"use client"

import { useState, useEffect, useCallback, use } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { format } from "date-fns"
import { ArrowLeft, RotateCcw, Loader2, ExternalLink, User, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"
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
import { RevisionDiffViewer } from "@/components/admin/revision-diff-viewer"
import type { Revision, RevisionTargetType } from "@/lib/types"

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
  create: "bg-green-100 text-green-800",
  update: "bg-blue-100 text-blue-800",
  delete: "bg-red-100 text-red-800",
  publish: "bg-purple-100 text-purple-800",
  unpublish: "bg-yellow-100 text-yellow-800",
  revert: "bg-orange-100 text-orange-800",
}

export default function RevisionDetailPage({ params }: { params: Promise<{ revisionId: string }> }) {
  const { revisionId } = use(params)
  const router = useRouter()
  
  const [revision, setRevision] = useState<Revision | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showRevertDialog, setShowRevertDialog] = useState(false)
  const [reverting, setReverting] = useState(false)

  const fetchRevision = useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetch(`/api/admin/revisions/${revisionId}`)
      if (!res.ok) throw new Error("Revision not found")
      const data = await res.json()
      setRevision(data.revision)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load revision")
    } finally {
      setLoading(false)
    }
  }, [revisionId])

  useEffect(() => {
    fetchRevision()
  }, [fetchRevision])

  const handleRevert = async () => {
    if (!revision) return
    
    setReverting(true)
    try {
      const res = await fetch(`/api/admin/revisions/${revisionId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "revert" })
      })
      
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Revert failed")
      }
      
      const data = await res.json()
      
      // Navigate to the new revision
      if (data.newRevisionId) {
        router.push(`/admin/history/${data.newRevisionId}`)
      } else {
        router.push("/admin/history")
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Revert failed")
    } finally {
      setReverting(false)
      setShowRevertDialog(false)
    }
  }

  const getEditLink = (rev: Revision): string => {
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
    return `${basePaths[rev.targetType]}/${rev.targetId}`
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error || !revision) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-destructive">{error || "Revision not found"}</p>
          <Button asChild variant="outline" className="mt-4">
            <Link href="/admin/history">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to History
            </Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/admin/history">
              <ArrowLeft className="w-5 h-5" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Revision Details</h1>
            <p className="text-sm text-muted-foreground font-mono">{revisionId}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {revision.action !== "delete" && revision.after && (
            <Button variant="outline" onClick={() => setShowRevertDialog(true)}>
              <RotateCcw className="w-4 h-4 mr-2" />
              Revert to this version
            </Button>
          )}
          {revision.action !== "delete" && (
            <Button asChild>
              <Link href={getEditLink(revision)}>
                <ExternalLink className="w-4 h-4 mr-2" />
                View Current
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Revision Info */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>{revision.message}</CardTitle>
            <div className="flex items-center gap-2">
              <Badge variant="outline">
                {targetTypeLabels[revision.targetType]}
              </Badge>
              <Badge className={actionColors[revision.action]}>
                {revision.action}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground block">Actor</span>
              <span className="flex items-center gap-1">
                <User className="w-3.5 h-3.5" />
                {revision.actorEmail}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block">Role</span>
              <Badge variant="secondary">{revision.actorRole}</Badge>
            </div>
            <div>
              <span className="text-muted-foreground block">Timestamp</span>
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {format(new Date(revision.timestamp), "MMM d, yyyy HH:mm:ss")}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block">Source</span>
              <span>{revision.meta?.source || "admin-ui"}</span>
            </div>
          </div>
          
          {revision.revertOfRevisionId && (
            <div className="mt-4 p-3 bg-orange-50 dark:bg-orange-950/20 rounded-lg">
              <span className="text-sm">
                This is a revert of revision{" "}
                <Link 
                  href={`/admin/history/${revision.revertOfRevisionId}`}
                  className="font-mono text-primary hover:underline"
                >
                  {revision.revertOfRevisionId}
                </Link>
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Diff Viewer */}
      <RevisionDiffViewer revision={revision} />

      {/* Revert Dialog */}
      <AlertDialog open={showRevertDialog} onOpenChange={setShowRevertDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revert to this version?</AlertDialogTitle>
            <AlertDialogDescription>
              This will restore the {targetTypeLabels[revision.targetType].toLowerCase()} to its state from{" "}
              <strong>{format(new Date(revision.timestamp), "MMM d, yyyy 'at' HH:mm")}</strong>.
              <br /><br />
              A new revision will be created to track this change. This action is reversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={reverting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleRevert} disabled={reverting}>
              {reverting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Reverting...
                </>
              ) : (
                <>
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Revert
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
