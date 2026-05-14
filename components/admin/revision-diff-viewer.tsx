"use client"

import { useState } from "react"
import { ChevronDown, ChevronRight, Plus, Minus, RefreshCw } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import type { Revision, FieldDiff, BlockDiff, ArrayDiff } from "@/lib/types"

interface RevisionDiffViewerProps {
  revision: Revision
  viewMode?: "side-by-side" | "unified"
}

export function RevisionDiffViewer({ revision, viewMode: initialMode = "unified" }: RevisionDiffViewerProps) {
  const [viewMode, setViewMode] = useState(initialMode)
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(["fields", "blocks"]))

  const toggleSection = (section: string) => {
    setExpandedSections(prev => {
      const next = new Set(prev)
      if (next.has(section)) {
        next.delete(section)
      } else {
        next.add(section)
      }
      return next
    })
  }

  const { diff, changeSummary } = revision

  // Handle missing or truncated diff data
  const fieldDiffs = diff?.fieldDiffs || []
  const blockDiffs = diff?.blockDiffs || []
  const arrayDiffs = diff?.arrayDiffs || []

  const hasFieldDiffs = fieldDiffs.length > 0
  const hasBlockDiffs = blockDiffs.length > 0
  const hasArrayDiffs = arrayDiffs.length > 0

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <RefreshCw className="w-5 h-5" />
            Changes
          </CardTitle>
          <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as typeof viewMode)}>
            <TabsList>
              <TabsTrigger value="unified">Unified</TabsTrigger>
              <TabsTrigger value="side-by-side">Side by Side</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </CardHeader>
      <CardContent>
        {/* Change Summary */}
        {changeSummary && changeSummary.length > 0 && (
          <div className="mb-6 p-4 bg-muted/50 rounded-lg">
            <h4 className="font-medium mb-2">Summary</h4>
            <ul className="text-sm space-y-1">
              {changeSummary.map((s, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-primary">•</span>
                  {s}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Field Diffs */}
        {hasFieldDiffs && (
          <DiffSection
            title="Field Changes"
            count={fieldDiffs.length}
            isExpanded={expandedSections.has("fields")}
            onToggle={() => toggleSection("fields")}
          >
            {viewMode === "unified" ? (
              <UnifiedFieldDiffs diffs={fieldDiffs} />
            ) : (
              <SideBySideFieldDiffs diffs={fieldDiffs} before={revision.before} after={revision.after} />
            )}
          </DiffSection>
        )}

        {/* Block Diffs */}
        {hasBlockDiffs && (
          <DiffSection
            title="Block Changes"
            count={blockDiffs.length}
            isExpanded={expandedSections.has("blocks")}
            onToggle={() => toggleSection("blocks")}
          >
            <BlockDiffs diffs={blockDiffs} />
          </DiffSection>
        )}

        {/* Array Diffs */}
        {hasArrayDiffs && (
          <DiffSection
            title="Array Changes"
            count={arrayDiffs.length}
            isExpanded={expandedSections.has("arrays")}
            onToggle={() => toggleSection("arrays")}
          >
            <ArrayDiffs diffs={arrayDiffs} />
          </DiffSection>
        )}

        {!hasFieldDiffs && !hasBlockDiffs && !hasArrayDiffs && (
          <div className="text-center text-muted-foreground py-8">
            No detailed changes to display
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// Collapsible section wrapper
function DiffSection({
  title,
  count,
  isExpanded,
  onToggle,
  children
}: {
  title: string
  count: number
  isExpanded: boolean
  onToggle: () => void
  children: React.ReactNode
}) {
  return (
    <Collapsible open={isExpanded} onOpenChange={onToggle} className="mb-4">
      <CollapsibleTrigger asChild>
        <Button variant="ghost" className="w-full justify-between p-4 h-auto">
          <span className="font-medium">{title}</span>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{count}</Badge>
            {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </div>
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="border rounded-lg p-4 mt-2">
          {children}
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

// Unified view for field diffs
function UnifiedFieldDiffs({ diffs }: { diffs: FieldDiff[] }) {
  return (
    <div className="font-mono text-sm space-y-2">
      {diffs.map((diff, i) => (
        <div key={i} className="flex items-start gap-2">
          <DiffIcon type={diff.type} />
          <div className="flex-1">
            <span className="text-muted-foreground">{diff.path}:</span>
            {diff.type === "changed" ? (
              <div className="ml-4">
                <div className="text-red-600 dark:text-red-400 line-through">
                  {formatValue(diff.from)}
                </div>
                <div className="text-green-600 dark:text-green-400">
                  {formatValue(diff.to)}
                </div>
              </div>
            ) : diff.type === "added" ? (
              <span className="ml-2 text-green-600 dark:text-green-400">
                {formatValue(diff.to)}
              </span>
            ) : (
              <span className="ml-2 text-red-600 dark:text-red-400 line-through">
                {formatValue(diff.from)}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

// Side by side view for field diffs
function SideBySideFieldDiffs({
  diffs,
  before,
  after
}: {
  diffs: FieldDiff[]
  before: Record<string, unknown> | null
  after: Record<string, unknown> | null
}) {
  return (
    <div className="grid grid-cols-2 gap-4">
      <div>
        <h5 className="font-medium mb-2 text-red-600 dark:text-red-400">Before</h5>
        <div className="font-mono text-sm space-y-1 bg-red-50 dark:bg-red-950/20 p-3 rounded">
          {diffs.map((diff, i) => (
            <div key={i} className={diff.type === "added" ? "opacity-30" : ""}>
              <span className="text-muted-foreground">{diff.path}:</span>{" "}
              <span className={diff.type !== "added" ? "text-red-600 dark:text-red-400" : ""}>
                {formatValue(diff.from)}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div>
        <h5 className="font-medium mb-2 text-green-600 dark:text-green-400">After</h5>
        <div className="font-mono text-sm space-y-1 bg-green-50 dark:bg-green-950/20 p-3 rounded">
          {diffs.map((diff, i) => (
            <div key={i} className={diff.type === "removed" ? "opacity-30" : ""}>
              <span className="text-muted-foreground">{diff.path}:</span>{" "}
              <span className={diff.type !== "removed" ? "text-green-600 dark:text-green-400" : ""}>
                {formatValue(diff.to)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// Block diffs display
function BlockDiffs({ diffs }: { diffs: BlockDiff[] }) {
  return (
    <div className="space-y-3">
      {diffs.map((diff, i) => (
        <div
          key={i}
          className={`p-3 rounded border-l-4 ${diff.type === "added" ? "border-green-500 bg-green-50 dark:bg-green-950/20" :
            diff.type === "removed" ? "border-red-500 bg-red-50 dark:bg-red-950/20" :
              diff.type === "moved" ? "border-blue-500 bg-blue-50 dark:bg-blue-950/20" :
                "border-yellow-500 bg-yellow-50 dark:bg-yellow-950/20"
            }`}
        >
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="outline" className="text-xs">
              {diff.blockType}
            </Badge>
            <Badge className={
              diff.type === "added" ? "bg-green-100 text-green-800" :
                diff.type === "removed" ? "bg-red-100 text-red-800" :
                  diff.type === "moved" ? "bg-blue-100 text-blue-800" :
                    "bg-yellow-100 text-yellow-800"
            }>
              {diff.type}
            </Badge>
            {diff.type === "moved" && (
              <span className="text-xs text-muted-foreground">
                Position {diff.fromIndex} → {diff.toIndex}
              </span>
            )}
          </div>

          {diff.fieldDiffs && diff.fieldDiffs.length > 0 && (
            <div className="mt-2 pl-4 border-l-2 border-muted">
              <UnifiedFieldDiffs diffs={diff.fieldDiffs} />
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

// Array diffs display
function ArrayDiffs({ diffs }: { diffs: ArrayDiff[] }) {
  return (
    <div className="space-y-4">
      {diffs.map((arr, i) => (
        <div key={i}>
          <h5 className="font-medium mb-2">{arr.path}</h5>
          <div className="space-y-1">
            {arr.ops.map((op, j) => (
              <div
                key={j}
                className={`flex items-center gap-2 text-sm font-mono p-2 rounded ${op.type === "add" ? "bg-green-50 dark:bg-green-950/20 text-green-700 dark:text-green-300" :
                  op.type === "remove" ? "bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-300" :
                    "bg-yellow-50 dark:bg-yellow-950/20 text-yellow-700 dark:text-yellow-300"
                  }`}
              >
                {op.type === "add" && <Plus className="w-4 h-4" />}
                {op.type === "remove" && <Minus className="w-4 h-4" />}
                {op.type === "update" && <RefreshCw className="w-4 h-4" />}
                <span>
                  {op.key && `[${op.key}] `}
                  {op.type === "add" && formatValue(op.toValue)}
                  {op.type === "remove" && formatValue(op.fromValue)}
                  {op.type === "update" && (
                    <>
                      <span className="line-through">{formatValue(op.fromValue)}</span>
                      {" → "}
                      {formatValue(op.toValue)}
                    </>
                  )}
                </span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

// Helper components
function DiffIcon({ type }: { type: FieldDiff["type"] }) {
  if (type === "added") return <Plus className="w-4 h-4 text-green-600 flex-shrink-0" />
  if (type === "removed") return <Minus className="w-4 h-4 text-red-600 flex-shrink-0" />
  return <RefreshCw className="w-4 h-4 text-yellow-600 flex-shrink-0" />
}

function formatValue(val: unknown): string {
  if (val === null) return "null"
  if (val === undefined) return "(none)"
  if (typeof val === "string") {
    if (val.length > 100) return `"${val.substring(0, 100)}..."`
    return `"${val}"`
  }
  if (typeof val === "object") {
    const str = JSON.stringify(val)
    if (str.length > 100) return str.substring(0, 100) + "..."
    return str
  }
  return String(val)
}
