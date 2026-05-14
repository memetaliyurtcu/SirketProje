/**
 * Revision Service
 * 
 * Server-side service for creating, querying, and reverting revisions.
 * Uses Firebase Admin SDK - never called from client.
 */

import { adminDb } from "@/lib/admin"
import { FieldValue, Timestamp } from "firebase-admin/firestore"
import { computeDiff, generateChangeSummary } from "./diff-engine"
import { isFeatureEnabled } from "@/modules/registry"
import type {
  Revision,
  RevisionTargetType,
  RevisionAction,
  RevisionPointer,
  StructuredDiff
} from "@/lib/types"
import type { SessionUser } from "@/lib/session"

// Collection names
export const REVISIONS_COLLECTION = "revisions"
export const REVISION_POINTERS_COLLECTION = "revisionPointers"

// Current schema version for forward compatibility
export const REVISION_SCHEMA_VERSION = 1

// ============================================
// Create Revision
// ============================================

export interface CreateRevisionParams {
  targetType: RevisionTargetType
  targetId: string
  action: RevisionAction
  before: Record<string, unknown> | null
  after: Record<string, unknown> | null
  actor: SessionUser
  message?: string
  meta?: Partial<Revision["meta"]>
  revertOfRevisionId?: string
}

/**
 * Create a new revision entry. No-op (returns empty id) when the
 * `revisions` feature flag is disabled — call sites can stay the same
 * across all profiles.
 */
export async function createRevision(params: CreateRevisionParams): Promise<string> {
  if (!isFeatureEnabled("revisions")) return ""
  const {
    targetType,
    targetId,
    action,
    before,
    after,
    actor,
    message,
    meta,
    revertOfRevisionId
  } = params

  // Compute diff
  const diff = computeDiff(before, after)
  
  // Generate change summary
  const changeSummary = generateChangeSummary(diff, targetType, action)
  
  // Build default message
  const defaultMessage = buildDefaultMessage(action, targetType, after)
  
  // Prepare revision document
  const revisionData = {
    targetType,
    targetId,
    action,
    actorUid: actor.uid,
    actorEmail: actor.email,
    actorRole: actor.role,
    timestamp: Timestamp.now(),
    message: message || defaultMessage,
    before: sanitizeForFirestore(truncateLargeFields(before)),
    after: sanitizeForFirestore(truncateLargeFields(after)),
    diff: sanitizeForFirestore(truncateDiff(diff)),
    changeSummary,
    meta: {
      source: meta?.source || "admin-ui",
      ipHash: meta?.ipHash,
      userAgentFamily: meta?.userAgentFamily,
      requestId: meta?.requestId
    },
    revertOfRevisionId: revertOfRevisionId || null,
    schemaVersion: REVISION_SCHEMA_VERSION
  }

  // Remove undefined values
  Object.keys(revisionData.meta).forEach(k => {
    if ((revisionData.meta as Record<string, unknown>)[k] === undefined) {
      delete (revisionData.meta as Record<string, unknown>)[k]
    }
  })

  // Write revision
  const revisionRef = await adminDb.collection(REVISIONS_COLLECTION).add(revisionData)
  
  // Update revision pointer
  await updateRevisionPointer(targetType, targetId, revisionRef.id)
  
  return revisionRef.id
}

/**
 * Update the revision pointer for quick lookups
 */
async function updateRevisionPointer(
  targetType: RevisionTargetType,
  targetId: string,
  latestRevisionId: string
): Promise<void> {
  const pointerId = `${targetType}:${targetId}`
  const pointerRef = adminDb.collection(REVISION_POINTERS_COLLECTION).doc(pointerId)
  
  await pointerRef.set({
    targetType,
    targetId,
    latestRevisionId,
    revisionCount: FieldValue.increment(1),
    updatedAt: Timestamp.now()
  }, { merge: true })
}

// ============================================
// Query Revisions
// ============================================

/**
 * Get revisions for a specific target document
 */
export async function getRevisionsByTarget(
  targetType: RevisionTargetType,
  targetId: string,
  options?: { limit?: number; before?: Date }
): Promise<Revision[]> {
  let query = adminDb
    .collection(REVISIONS_COLLECTION)
    .where("targetType", "==", targetType)
    .where("targetId", "==", targetId)
    .orderBy("timestamp", "desc")

  if (options?.before) {
    query = query.where("timestamp", "<", Timestamp.fromDate(options.before))
  }

  if (options?.limit) {
    query = query.limit(options.limit)
  }

  const snapshot = await query.get()
  return snapshot.docs.map(doc => docToRevision(doc))
}

/**
 * Get a single revision by ID
 */
export async function getRevisionById(id: string): Promise<Revision | null> {
  const doc = await adminDb.collection(REVISIONS_COLLECTION).doc(id).get()
  if (!doc.exists) return null
  return docToRevision(doc)
}

/**
 * Get the latest revision for a target
 */
export async function getLatestRevision(
  targetType: RevisionTargetType,
  targetId: string
): Promise<Revision | null> {
  const revisions = await getRevisionsByTarget(targetType, targetId, { limit: 1 })
  return revisions[0] || null
}

/**
 * Get revision pointer (for conflict detection)
 */
export async function getRevisionPointer(
  targetType: RevisionTargetType,
  targetId: string
): Promise<RevisionPointer | null> {
  const pointerId = `${targetType}:${targetId}`
  const doc = await adminDb.collection(REVISION_POINTERS_COLLECTION).doc(pointerId).get()
  
  if (!doc.exists) return null
  
  const data = doc.data()!
  return {
    targetType: data.targetType,
    targetId: data.targetId,
    latestRevisionId: data.latestRevisionId,
    revisionCount: data.revisionCount,
    updatedAt: data.updatedAt?.toDate() || new Date()
  }
}

/**
 * List revisions with filters (for global history view)
 */
export async function listRevisions(options: {
  limit?: number
  actorUid?: string
  targetType?: RevisionTargetType
  action?: RevisionAction
  before?: Date
  after?: Date
}): Promise<Revision[]> {
  let query: FirebaseFirestore.Query = adminDb
    .collection(REVISIONS_COLLECTION)
    .orderBy("timestamp", "desc")

  if (options.actorUid) {
    query = query.where("actorUid", "==", options.actorUid)
  }

  if (options.targetType) {
    query = query.where("targetType", "==", options.targetType)
  }

  if (options.action) {
    query = query.where("action", "==", options.action)
  }

  if (options.before) {
    query = query.where("timestamp", "<", Timestamp.fromDate(options.before))
  }

  if (options.after) {
    query = query.where("timestamp", ">", Timestamp.fromDate(options.after))
  }

  if (options.limit) {
    query = query.limit(options.limit)
  } else {
    query = query.limit(50) // Default limit
  }

  const snapshot = await query.get()
  return snapshot.docs.map(doc => docToRevision(doc))
}

// ============================================
// Revert to Revision
// ============================================

export interface RevertResult {
  success: boolean
  newRevisionId?: string
  error?: string
  warnings?: string[]
}

/**
 * Revert a document to the state at a specific revision
 * Uses R.after as the target state (approved by user)
 */
export async function revertToRevision(
  revisionId: string,
  actor: SessionUser
): Promise<RevertResult> {
  // 1. Load target revision
  const targetRevision = await getRevisionById(revisionId)
  if (!targetRevision) {
    return { success: false, error: "Revision not found" }
  }

  // 2. Determine target state (R.after = state AT that revision)
  const desiredState = targetRevision.after
  if (!desiredState) {
    return { success: false, error: "Cannot revert to a delete revision (no after state)" }
  }

  // 3. Determine collection name
  const collectionName = getCollectionName(targetRevision.targetType)
  if (!collectionName) {
    return { success: false, error: `Unknown target type: ${targetRevision.targetType}` }
  }

  const docRef = adminDb.collection(collectionName).doc(targetRevision.targetId)

  // 4. Load current document
  const currentDoc = await docRef.get()
  const currentState = currentDoc.exists 
    ? { id: currentDoc.id, ...currentDoc.data() } as Record<string, unknown>
    : null

  // 5. Validate revert (check for warnings)
  const warnings: string[] = []
  
  // Check for storage references that might not exist
  if (desiredState.storagePath && typeof desiredState.storagePath === "string") {
    // Could add storage existence check here
    warnings.push("Storage file references will be restored - verify files exist")
  }

  // 6. Perform revert in transaction
  try {
    const newRevisionId = await adminDb.runTransaction(async (tx) => {
      // Prepare the reverted document (exclude id from data)
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { id: _id, ...docData } = desiredState as Record<string, unknown>
      const revertedDoc = {
        ...docData,
        updatedAt: FieldValue.serverTimestamp()
      }
      
      // Write the reverted state
      if (currentState) {
        tx.update(docRef, revertedDoc)
      } else {
        // Document was deleted, restore it
        tx.set(docRef, revertedDoc)
      }

      // Create revert revision
      const diff = computeDiff(currentState, desiredState as Record<string, unknown>)
      const revisionData = {
        targetType: targetRevision.targetType,
        targetId: targetRevision.targetId,
        action: "revert" as RevisionAction,
        actorUid: actor.uid,
        actorEmail: actor.email,
        actorRole: actor.role,
        timestamp: Timestamp.now(),
        message: `Reverted to revision from ${formatTimestamp(targetRevision.timestamp)}`,
        before: sanitizeForFirestore(truncateLargeFields(currentState)),
        after: sanitizeForFirestore(truncateLargeFields(desiredState as Record<string, unknown>)),
        diff: sanitizeForFirestore(truncateDiff(diff)),
        changeSummary: [`Reverted to state from ${formatTimestamp(targetRevision.timestamp)}`],
        meta: { source: "admin-ui" as const },
        revertOfRevisionId: revisionId,
        schemaVersion: REVISION_SCHEMA_VERSION
      }

      const newRevRef = adminDb.collection(REVISIONS_COLLECTION).doc()
      tx.set(newRevRef, revisionData)

      // Update pointer
      const pointerId = `${targetRevision.targetType}:${targetRevision.targetId}`
      const pointerRef = adminDb.collection(REVISION_POINTERS_COLLECTION).doc(pointerId)
      tx.set(pointerRef, {
        targetType: targetRevision.targetType,
        targetId: targetRevision.targetId,
        latestRevisionId: newRevRef.id,
        revisionCount: FieldValue.increment(1),
        updatedAt: Timestamp.now()
      }, { merge: true })

      return newRevRef.id
    })

    return { 
      success: true, 
      newRevisionId,
      warnings: warnings.length > 0 ? warnings : undefined
    }
  } catch (error) {
    console.error("Revert failed:", error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Unknown error during revert" 
    }
  }
}

// ============================================
// Conflict Detection
// ============================================

/**
 * Check if document has been modified since a base revision
 * Returns true if there's a conflict
 */
export async function checkConflict(
  targetType: RevisionTargetType,
  targetId: string,
  baseRevisionId: string | undefined
): Promise<{ hasConflict: boolean; latestRevisionId?: string }> {
  if (!baseRevisionId) {
    // No base revision provided - cannot detect conflict, allow write
    return { hasConflict: false }
  }

  const pointer = await getRevisionPointer(targetType, targetId)
  
  if (!pointer) {
    // No revisions exist yet - no conflict
    return { hasConflict: false }
  }

  if (pointer.latestRevisionId !== baseRevisionId) {
    return { 
      hasConflict: true, 
      latestRevisionId: pointer.latestRevisionId 
    }
  }

  return { hasConflict: false }
}

// ============================================
// Helper Functions
// ============================================

function docToRevision(doc: FirebaseFirestore.DocumentSnapshot): Revision {
  const data = doc.data()!
  return {
    id: doc.id,
    targetType: data.targetType,
    targetId: data.targetId,
    action: data.action,
    actorUid: data.actorUid,
    actorEmail: data.actorEmail,
    actorRole: data.actorRole,
    timestamp: data.timestamp?.toDate() || new Date(),
    message: data.message,
    before: data.before,
    after: data.after,
    diff: data.diff,
    changeSummary: data.changeSummary || [],
    meta: data.meta || { source: "admin-ui" },
    revertOfRevisionId: data.revertOfRevisionId,
    schemaVersion: data.schemaVersion || 1
  }
}

function getCollectionName(targetType: RevisionTargetType): string | null {
  const mapping: Record<RevisionTargetType, string> = {
    sitePage: "sitePages",
    projectActivity: "projectActivities",
    download: "downloads",
    publication: "publications",
    partner: "partners",
    siteSetting: "siteSettings",
    event: "events",
    i18nLocale: "i18n"
  }
  return mapping[targetType] || null
}


function buildDefaultMessage(
  action: RevisionAction, 
  targetType: RevisionTargetType, 
  after: Record<string, unknown> | null
): string {
  const title = after?.title || after?.name || after?.slug || "item"
  const typeLabel = targetType.replace(/([A-Z])/g, " $1").toLowerCase().trim()
  
  switch (action) {
    case "create": return `Created ${typeLabel}: ${title}`
    case "update": return `Updated ${typeLabel}: ${title}`
    case "delete": return `Deleted ${typeLabel}`
    case "publish": return `Published ${typeLabel}: ${title}`
    case "unpublish": return `Unpublished ${typeLabel}: ${title}`
    case "revert": return `Reverted ${typeLabel}: ${title}`
    default: return `Modified ${typeLabel}: ${title}`
  }
}

function formatTimestamp(date: Date): string {
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  })
}

// Maximum size for string fields in KB (keep well under 1MB total)
const MAX_FIELD_SIZE_KB = 50
const MAX_FIELD_SIZE = MAX_FIELD_SIZE_KB * 1024

// Fields that commonly contain large content
const LARGE_FIELD_NAMES = new Set(["content", "blocks", "rows", "gallery", "attachments"])

/**
 * Truncate large fields to prevent exceeding Firestore's 1MB document limit
 */
function truncateLargeFields(obj: Record<string, unknown> | null): Record<string, unknown> | null {
  if (!obj) return null
  
  const result: Record<string, unknown> = {}
  
  for (const [key, value] of Object.entries(obj)) {
    if (LARGE_FIELD_NAMES.has(key) && value !== null && value !== undefined) {
      const stringified = JSON.stringify(value)
      if (stringified.length > MAX_FIELD_SIZE) {
        // Store a truncation marker with field metadata
        result[key] = {
          __truncated: true,
          __originalLength: stringified.length,
          __preview: typeof value === "string" 
            ? value.substring(0, 500) + "...[truncated]" 
            : `[${Array.isArray(value) ? value.length + " items" : "object"} - ${Math.round(stringified.length / 1024)}KB]`
        }
      } else {
        result[key] = value
      }
    } else if (typeof value === "string" && value.length > MAX_FIELD_SIZE) {
      // Truncate unexpectedly large string fields
      result[key] = value.substring(0, MAX_FIELD_SIZE) + "...[truncated]"
    } else {
      result[key] = value
    }
  }
  
  return result
}

/**
 * Truncate diff to prevent exceeding document limits
 */
function truncateDiff(diff: StructuredDiff): StructuredDiff {
  const maxDiffBytes = 200 * 1024 // 200KB max for diff
  const stringified = JSON.stringify(diff)
  
  if (stringified.length <= maxDiffBytes) {
    return diff
  }
  
  // Return simplified diff if too large
  return {
    fields: {},
    blocks: [],
    arrays: {},
    __truncated: true,
    __note: `Diff too large (${Math.round(stringified.length / 1024)}KB) - see change summary for details`
  } as unknown as StructuredDiff
}

/**
 * Remove undefined values and convert Dates for Firestore
 */
function sanitizeForFirestore(obj: unknown): unknown {
  if (obj === null || obj === undefined) return null
  
  if (obj instanceof Date) {
    return Timestamp.fromDate(obj)
  }
  
  if (Array.isArray(obj)) {
    return obj.map(sanitizeForFirestore)
  }
  
  if (typeof obj === "object") {
    const result: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
      if (value !== undefined) {
        result[key] = sanitizeForFirestore(value)
      }
    }
    return result
  }
  
  return obj
}
