/**
 * Diff Engine for Git-like Change Tracking
 * 
 * Computes structured diffs between document states:
 * - Field-level diffs for primitives
 * - Array diffs with add/remove/update/move detection
 * - Block-aware diffs for ContentBlock arrays
 */

import type { 
  FieldDiff, 
  ArrayDiff, 
  ArrayDiffOp, 
  BlockDiff, 
  StructuredDiff,
  ContentBlock 
} from "@/lib/types"

// Fields to ignore when computing diffs (timestamps, internal fields)
const IGNORED_FIELDS = new Set([
  "updatedAt", 
  "createdAt", 
  "_revisionId",
  "id" // ID doesn't change
])

// Fields that identify objects in arrays (stable keys)
const ARRAY_KEY_FIELDS = ["id", "blockId", "storagePath", "slug"]

/**
 * Main entry point: compute a full structured diff between two states
 */
export function computeDiff(
  before: Record<string, unknown> | null, 
  after: Record<string, unknown> | null
): StructuredDiff {
  const result: StructuredDiff = {
    fieldDiffs: [],
    arrayDiffs: [],
    blockDiffs: []
  }

  // Handle create/delete cases
  if (!before && after) {
    // Create: all fields are "added"
    result.fieldDiffs = Object.keys(after)
      .filter(k => !IGNORED_FIELDS.has(k))
      .map(k => ({ path: k, type: "added" as const, to: after[k] }))
    return result
  }

  if (before && !after) {
    // Delete: all fields are "removed"
    result.fieldDiffs = Object.keys(before)
      .filter(k => !IGNORED_FIELDS.has(k))
      .map(k => ({ path: k, type: "removed" as const, from: before[k] }))
    return result
  }

  if (!before || !after) {
    return result
  }

  // Update: compute detailed diff
  const allKeys = new Set([...Object.keys(before), ...Object.keys(after)])

  for (const key of allKeys) {
    if (IGNORED_FIELDS.has(key)) continue

    const beforeVal = before[key]
    const afterVal = after[key]

    // Check for blocks (ContentBlock arrays)
    if (key === "blocks" || key === "content") {
      if (Array.isArray(beforeVal) && Array.isArray(afterVal)) {
        // Check if it's a ContentBlock array
        if (isContentBlockArray(beforeVal) || isContentBlockArray(afterVal)) {
          result.blockDiffs = computeBlockDiffs(
            beforeVal as ContentBlock[], 
            afterVal as ContentBlock[]
          )
          continue
        }
      }
    }

    // Check for arrays
    if (Array.isArray(beforeVal) && Array.isArray(afterVal)) {
      const arrayDiff = computeArrayDiff(beforeVal, afterVal, key)
      if (arrayDiff.ops.length > 0) {
        result.arrayDiffs.push(arrayDiff)
      }
      continue
    }

    // Check for nested objects
    if (isPlainObject(beforeVal) && isPlainObject(afterVal)) {
      const nestedDiffs = computeFieldDiffs(
        beforeVal as Record<string, unknown>, 
        afterVal as Record<string, unknown>, 
        key
      )
      result.fieldDiffs.push(...nestedDiffs)
      continue
    }

    // Primitive comparison
    if (!deepEqual(beforeVal, afterVal)) {
      if (beforeVal === undefined) {
        result.fieldDiffs.push({ path: key, type: "added", to: afterVal })
      } else if (afterVal === undefined) {
        result.fieldDiffs.push({ path: key, type: "removed", from: beforeVal })
      } else {
        result.fieldDiffs.push({ path: key, type: "changed", from: beforeVal, to: afterVal })
      }
    }
  }

  return result
}

/**
 * Compute field-level diffs for nested objects
 */
export function computeFieldDiffs(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
  basePath: string = ""
): FieldDiff[] {
  const diffs: FieldDiff[] = []
  const allKeys = new Set([...Object.keys(before), ...Object.keys(after)])

  for (const key of allKeys) {
    if (IGNORED_FIELDS.has(key)) continue

    const path = basePath ? `${basePath}.${key}` : key
    const beforeVal = before[key]
    const afterVal = after[key]

    if (isPlainObject(beforeVal) && isPlainObject(afterVal)) {
      // Recurse into nested objects
      diffs.push(...computeFieldDiffs(
        beforeVal as Record<string, unknown>,
        afterVal as Record<string, unknown>,
        path
      ))
    } else if (!deepEqual(beforeVal, afterVal)) {
      if (beforeVal === undefined) {
        diffs.push({ path, type: "added", to: afterVal })
      } else if (afterVal === undefined) {
        diffs.push({ path, type: "removed", from: beforeVal })
      } else {
        diffs.push({ path, type: "changed", from: beforeVal, to: afterVal })
      }
    }
  }

  return diffs
}

/**
 * Compute array diff with add/remove/update/move detection
 */
export function computeArrayDiff(
  before: unknown[],
  after: unknown[],
  path: string
): ArrayDiff {
  const ops: ArrayDiffOp[] = []

  // Try to find a stable key field
  const keyField = findKeyField(before, after)

  if (keyField) {
    // Object array with stable keys - match by key
    const beforeMap = new Map(
      before.map((item, idx) => [(item as Record<string, unknown>)[keyField] as string, { item, idx }])
    )
    const afterMap = new Map(
      after.map((item, idx) => [(item as Record<string, unknown>)[keyField] as string, { item, idx }])
    )

    // Find removed items
    for (const [key, { item, idx }] of beforeMap) {
      if (!afterMap.has(key)) {
        ops.push({ type: "remove", key, index: idx, fromValue: item })
      }
    }

    // Find added and updated/moved items
    for (const [key, { item: afterItem, idx: afterIdx }] of afterMap) {
      const beforeEntry = beforeMap.get(key)

      if (!beforeEntry) {
        ops.push({ type: "add", key, index: afterIdx, toValue: afterItem })
      } else {
        const { item: beforeItem, idx: beforeIdx } = beforeEntry

        // Check for move
        if (beforeIdx !== afterIdx) {
          ops.push({ type: "move", key, fromIndex: beforeIdx, toIndex: afterIdx })
        }

        // Check for update
        if (!deepEqual(beforeItem, afterItem)) {
          ops.push({ type: "update", key, fromValue: beforeItem, toValue: afterItem })
        }
      }
    }
  } else {
    // Primitive array or no stable keys - simple diff
    const beforeSet = new Set(before.map(v => JSON.stringify(v)))
    const afterSet = new Set(after.map(v => JSON.stringify(v)))

    before.forEach((item, idx) => {
      const key = JSON.stringify(item)
      if (!afterSet.has(key)) {
        ops.push({ type: "remove", index: idx, fromValue: item })
      }
    })

    after.forEach((item, idx) => {
      const key = JSON.stringify(item)
      if (!beforeSet.has(key)) {
        ops.push({ type: "add", index: idx, toValue: item })
      }
    })
  }

  return { path, ops }
}

/**
 * Compute block-aware diffs for ContentBlock arrays
 */
export function computeBlockDiffs(
  before: ContentBlock[],
  after: ContentBlock[]
): BlockDiff[] {
  const diffs: BlockDiff[] = []

  const beforeMap = new Map(before.map((b, idx) => [b.id, { block: b, idx }]))
  const afterMap = new Map(after.map((b, idx) => [b.id, { block: b, idx }]))

  // Find removed blocks
  for (const [id, { block, idx }] of beforeMap) {
    if (!afterMap.has(id)) {
      diffs.push({
        blockId: id,
        type: "removed",
        blockType: block.type,
        fromIndex: idx
      })
    }
  }

  // Find added, moved, updated blocks
  for (const [id, { block: afterBlock, idx: afterIdx }] of afterMap) {
    const beforeEntry = beforeMap.get(id)

    if (!beforeEntry) {
      diffs.push({
        blockId: id,
        type: "added",
        blockType: afterBlock.type,
        toIndex: afterIdx
      })
    } else {
      const { block: beforeBlock, idx: beforeIdx } = beforeEntry
      const isMoved = beforeIdx !== afterIdx
      const isUpdated = !deepEqual(beforeBlock, afterBlock)

      if (isMoved && isUpdated) {
        // Both moved and updated - prioritize "updated" with position info
        const fieldDiffs = computeFieldDiffs(
          beforeBlock.data as Record<string, unknown>,
          afterBlock.data as Record<string, unknown>,
          "data"
        )
        diffs.push({
          blockId: id,
          type: "updated",
          blockType: afterBlock.type,
          fromIndex: beforeIdx,
          toIndex: afterIdx,
          fieldDiffs
        })
      } else if (isMoved) {
        diffs.push({
          blockId: id,
          type: "moved",
          blockType: afterBlock.type,
          fromIndex: beforeIdx,
          toIndex: afterIdx
        })
      } else if (isUpdated) {
        const fieldDiffs = computeFieldDiffs(
          beforeBlock.data as Record<string, unknown>,
          afterBlock.data as Record<string, unknown>,
          "data"
        )
        diffs.push({
          blockId: id,
          type: "updated",
          blockType: afterBlock.type,
          fromIndex: beforeIdx,
          toIndex: afterIdx,
          fieldDiffs
        })
      }
    }
  }

  return diffs
}

/**
 * Generate human-readable change summary
 */
export function generateChangeSummary(
  diff: StructuredDiff, 
  targetType: string,
  action: string
): string[] {
  const summary: string[] = []

  // High-level action
  if (action === "create") {
    summary.push(`Created new ${formatTargetType(targetType)}`)
  } else if (action === "delete") {
    summary.push(`Deleted ${formatTargetType(targetType)}`)
  } else if (action === "revert") {
    summary.push(`Reverted ${formatTargetType(targetType)} to previous version`)
  }

  // Field changes
  const addedFields = diff.fieldDiffs.filter(d => d.type === "added")
  const removedFields = diff.fieldDiffs.filter(d => d.type === "removed")
  const changedFields = diff.fieldDiffs.filter(d => d.type === "changed")

  if (changedFields.length > 0) {
    const fieldNames = changedFields.slice(0, 3).map(d => formatFieldPath(d.path))
    const more = changedFields.length > 3 ? ` and ${changedFields.length - 3} more` : ""
    summary.push(`Modified ${fieldNames.join(", ")}${more}`)
  }

  if (addedFields.length > 0) {
    summary.push(`Added ${addedFields.length} field(s)`)
  }

  if (removedFields.length > 0) {
    summary.push(`Removed ${removedFields.length} field(s)`)
  }

  // Block changes
  const addedBlocks = diff.blockDiffs.filter(d => d.type === "added")
  const removedBlocks = diff.blockDiffs.filter(d => d.type === "removed")
  const updatedBlocks = diff.blockDiffs.filter(d => d.type === "updated")
  const movedBlocks = diff.blockDiffs.filter(d => d.type === "moved")

  if (addedBlocks.length > 0) {
    summary.push(`Added ${addedBlocks.length} block(s): ${addedBlocks.map(b => b.blockType).join(", ")}`)
  }

  if (removedBlocks.length > 0) {
    summary.push(`Removed ${removedBlocks.length} block(s)`)
  }

  if (updatedBlocks.length > 0) {
    summary.push(`Updated ${updatedBlocks.length} block(s)`)
  }

  if (movedBlocks.length > 0) {
    summary.push(`Reordered ${movedBlocks.length} block(s)`)
  }

  // Array changes
  for (const arr of diff.arrayDiffs) {
    const adds = arr.ops.filter(o => o.type === "add").length
    const removes = arr.ops.filter(o => o.type === "remove").length
    if (adds > 0 || removes > 0) {
      const parts: string[] = []
      if (adds > 0) parts.push(`+${adds}`)
      if (removes > 0) parts.push(`-${removes}`)
      summary.push(`${formatFieldPath(arr.path)}: ${parts.join(", ")} items`)
    }
  }

  return summary.length > 0 ? summary : ["No significant changes detected"]
}

// ============================================
// Helper Functions
// ============================================

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val) && !(val instanceof Date)
}

function isContentBlockArray(arr: unknown[]): boolean {
  if (arr.length === 0) return false
  const first = arr[0]
  return isPlainObject(first) && "id" in first && "type" in first && "data" in first
}

function findKeyField(before: unknown[], after: unknown[]): string | null {
  const sample = [...before, ...after].find(item => isPlainObject(item))
  if (!sample || !isPlainObject(sample)) return null

  for (const field of ARRAY_KEY_FIELDS) {
    if (field in sample) return field
  }
  return null
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (typeof a !== typeof b) return false
  if (a === null || b === null) return a === b

  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime()
  }

  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false
    return a.every((v, i) => deepEqual(v, b[i]))
  }

  if (isPlainObject(a) && isPlainObject(b)) {
    const aKeys = Object.keys(a)
    const bKeys = Object.keys(b)
    if (aKeys.length !== bKeys.length) return false
    return aKeys.every(k => deepEqual(a[k], (b as Record<string, unknown>)[k]))
  }

  return false
}

function formatTargetType(type: string): string {
  const labels: Record<string, string> = {
    sitePage: "page",
    projectActivity: "project activity",
    download: "download",
    publication: "publication",
    partner: "partner",
    siteSetting: "site settings",
    event: "event"
  }
  return labels[type] || type
}

function formatFieldPath(path: string): string {
  // Convert camelCase to readable: "coverImage" -> "cover image"
  return path
    .split(".")
    .pop()!
    .replace(/([A-Z])/g, " $1")
    .toLowerCase()
    .trim()
}
