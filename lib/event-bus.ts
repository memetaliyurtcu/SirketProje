/**
 * Typed in-process event bus for server-side decoupling.
 *
 * Usage:
 *   import { eventBus } from "@/lib/event-bus"
 *
 *   // Subscribe
 *   eventBus.on("content.published", ({ collection, docId }) => {
 *     // e.g. trigger reindex
 *   })
 *
 *   // Emit
 *   eventBus.emit("content.published", { collection: "events", docId: "abc" })
 */

import { EventEmitter } from "events"

// ── Event payloads ───────────────────────────────────────────────────────────

export interface CmsEvents {
  "content.published": { collection: string; docId: string; title?: string }
  "content.unpublished": { collection: string; docId: string }
  "content.deleted": { collection: string; docId: string }
  "content.created": { collection: string; docId: string }
  "contact.submitted": { messageId: string; email: string }
  "user.registered": { uid: string; email: string; role: string }
  "user.deactivated": { uid: string }
  "comment.posted": { collection: string; docId: string; commentId: string; authorUid: string; mentions: string[] }
  "comment.moderated": { collection: string; docId: string; commentId: string; status: "approved" | "rejected" }
  "media.uploaded": { path: string; url: string; uploadedBy: string }
  "media.deleted": { path: string }
  "review.submitted": { collection: string; docId: string; submittedBy: string }
  "review.approved": { collection: string; docId: string; approvedBy: string }
  "review.rejected": { collection: string; docId: string; rejectedBy: string; comment?: string }
}

export type CmsEventName = keyof CmsEvents

// ── Typed emitter ────────────────────────────────────────────────────────────

class TypedEventBus {
  private emitter = new EventEmitter()

  constructor() {
    this.emitter.setMaxListeners(50)
  }

  on<K extends CmsEventName>(event: K, listener: (payload: CmsEvents[K]) => void): this {
    this.emitter.on(event, listener)
    return this
  }

  once<K extends CmsEventName>(event: K, listener: (payload: CmsEvents[K]) => void): this {
    this.emitter.once(event, listener)
    return this
  }

  off<K extends CmsEventName>(event: K, listener: (payload: CmsEvents[K]) => void): this {
    this.emitter.off(event, listener)
    return this
  }

  emit<K extends CmsEventName>(event: K, payload: CmsEvents[K]): void {
    this.emitter.emit(event, payload)
  }
}

// Singleton — shared across all route handlers in the same Node process.
// Note: in serverless environments each invocation is a separate process;
// use Firestore triggers or webhooks for cross-invocation coordination.
export const eventBus = new TypedEventBus()
