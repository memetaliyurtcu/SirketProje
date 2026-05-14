"use client"

import { useState, useEffect, useCallback } from "react"
import { Loader2 } from "lucide-react"
import { RevisionTimeline } from "./revision-timeline"
import type { Revision, RevisionTargetType } from "@/lib/types"

interface DocumentHistoryProps {
  targetType: RevisionTargetType
  targetId: string
  canRevert?: boolean
  onReverted?: () => void
}

export function DocumentHistory({ 
  targetType, 
  targetId, 
  canRevert = false,
  onReverted
}: DocumentHistoryProps) {
  const [revisions, setRevisions] = useState<Revision[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchHistory = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      
      const res = await fetch(`/api/admin/content/${targetType}/${targetId}/history?limit=50`)
      if (!res.ok) throw new Error("Failed to fetch history")
      
      const data = await res.json()
      setRevisions(data.revisions || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error")
    } finally {
      setLoading(false)
    }
  }, [targetType, targetId])

  useEffect(() => {
    fetchHistory()
  }, [fetchHistory])

  const handleRevert = async (revisionId: string) => {
    const res = await fetch(`/api/admin/revisions/${revisionId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "revert" })
    })
    
    if (!res.ok) {
      const data = await res.json()
      throw new Error(data.error || "Revert failed")
    }
    
    // Refresh history after revert
    await fetchHistory()
    
    // Notify parent to refresh content
    if (onReverted) {
      onReverted()
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center text-destructive py-8">
        <p>{error}</p>
      </div>
    )
  }

  return (
    <RevisionTimeline
      revisions={revisions}
      canRevert={canRevert}
      onRevert={handleRevert}
    />
  )
}
