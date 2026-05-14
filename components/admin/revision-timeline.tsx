"use client"

import { useState } from "react"
import { format } from "date-fns"
import { History, RotateCcw, ChevronDown, ChevronRight, User, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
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
import type { Revision } from "@/lib/types"

interface RevisionTimelineProps {
  revisions: Revision[]
  onRevert?: (revisionId: string) => Promise<void>
  canRevert?: boolean
  isLoading?: boolean
}

const actionColors: Record<string, string> = {
  create: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  update: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  delete: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  publish: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  unpublish: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  revert: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
}

export function RevisionTimeline({
  revisions,
  onRevert,
  canRevert = false,
  isLoading = false
}: RevisionTimelineProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [revertingId, setRevertingId] = useState<string | null>(null)
  const [confirmRevert, setConfirmRevert] = useState<Revision | null>(null)

  const handleRevert = async (revision: Revision) => {
    if (!onRevert) return
    setRevertingId(revision.id)
    try {
      await onRevert(revision.id)
    } finally {
      setRevertingId(null)
      setConfirmRevert(null)
    }
  }

  if (revisions.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <History className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
          <p className="text-muted-foreground">No revision history yet</p>
          <p className="text-sm text-muted-foreground/70 mt-1">
            Changes will appear here after the first edit
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="w-5 h-5" />
            Revision History
            <Badge variant="secondary" className="ml-auto">
              {revisions.length} revision{revisions.length !== 1 ? "s" : ""}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-4 top-0 bottom-0 w-px bg-border" />

            {/* Revision items */}
            <div className="space-y-4">
              {revisions.map((revision, index) => (
                <Collapsible
                  key={revision.id}
                  open={expandedId === revision.id}
                  onOpenChange={(open) => setExpandedId(open ? revision.id : null)}
                >
                  <div className="relative pl-10">
                    {/* Timeline dot */}
                    <div className={`absolute left-2.5 w-3 h-3 rounded-full border-2 border-background ${index === 0 ? "bg-primary" : "bg-muted-foreground/30"
                      }`} />

                    {/* Revision card */}
                    <div className="border rounded-lg p-4 bg-card hover:bg-muted/50 transition-colors">
                      <div className="flex items-start justify-between gap-4">
                        <CollapsibleTrigger asChild>
                          <div className="flex-1 text-left cursor-pointer">
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge className={actionColors[revision.action] || "bg-gray-100"}>
                                {revision.action}
                              </Badge>
                              {revision.revertOfRevisionId && (
                                <Badge variant="outline" className="text-xs">
                                  <RotateCcw className="w-3 h-3 mr-1" />
                                  Revert
                                </Badge>
                              )}
                              {index === 0 && (
                                <Badge variant="secondary" className="text-xs">Current</Badge>
                              )}
                            </div>
                            <p className="font-medium mt-1">{revision.message}</p>
                            <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <User className="w-3.5 h-3.5" />
                                {revision.actorEmail}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" />
                                {format(new Date(revision.timestamp), "MMM d, yyyy 'at' HH:mm")}
                              </span>
                            </div>
                          </div>
                        </CollapsibleTrigger>
                        <div className="flex items-center gap-2">
                          {canRevert && index > 0 && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation()
                                setConfirmRevert(revision)
                              }}
                              disabled={revertingId === revision.id}
                            >
                              <RotateCcw className="w-4 h-4 mr-1" />
                              Revert
                            </Button>
                          )}
                          <CollapsibleTrigger asChild>
                            <button className="p-1 hover:bg-muted rounded" type="button">
                              {expandedId === revision.id ? (
                                <ChevronDown className="w-5 h-5 text-muted-foreground" />
                              ) : (
                                <ChevronRight className="w-5 h-5 text-muted-foreground" />
                              )}
                            </button>
                          </CollapsibleTrigger>
                        </div>
                      </div>

                      <CollapsibleContent>
                        <div className="mt-4 pt-4 border-t">
                          {/* Change Summary */}
                          {revision.changeSummary && revision.changeSummary.length > 0 && (
                            <div className="mb-4">
                              <h4 className="text-sm font-medium mb-2">Changes</h4>
                              <ul className="text-sm text-muted-foreground space-y-1">
                                {revision.changeSummary.map((summary, i) => (
                                  <li key={i} className="flex items-start gap-2">
                                    <span className="text-primary">•</span>
                                    {summary}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* Diff details could be expanded here */}
                          <div className="text-xs text-muted-foreground">
                            <span>Revision ID: {revision.id}</span>
                            {revision.meta?.source && (
                              <span className="ml-4">Source: {revision.meta.source}</span>
                            )}
                          </div>
                        </div>
                      </CollapsibleContent>
                    </div>
                  </div>
                </Collapsible>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Revert Confirmation Dialog */}
      <AlertDialog open={!!confirmRevert} onOpenChange={() => setConfirmRevert(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revert to this version?</AlertDialogTitle>
            <AlertDialogDescription>
              This will restore the document to its state from{" "}
              <strong>
                {confirmRevert && format(new Date(confirmRevert.timestamp), "MMM d, yyyy 'at' HH:mm")}
              </strong>
              . A new revision will be created to record this change.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => confirmRevert && handleRevert(confirmRevert)}
              disabled={!!revertingId}
            >
              {revertingId ? "Reverting..." : "Revert"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
