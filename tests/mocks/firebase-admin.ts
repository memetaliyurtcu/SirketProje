/**
 * Firebase Admin SDK Mock
 *
 * In-memory Firestore mock with document storage,
 * Auth mock for session cookie creation/verification,
 * Storage mock for file operations.
 */

import { vi } from "vitest"

// ============================================
// In-Memory Document Store
// ============================================
type DocumentData = Record<string, unknown>
type CollectionStore = Map<string, DocumentData>

const collections = new Map<string, CollectionStore>()

export function getCollection(name: string): CollectionStore {
  if (!collections.has(name)) {
    collections.set(name, new Map())
  }
  return collections.get(name)!
}

export function clearAllCollections() {
  collections.clear()
}

export function seedDocument(collection: string, id: string, data: DocumentData) {
  getCollection(collection).set(id, { ...data, id })
}

// ============================================
// Mock Document Reference
// ============================================
function createDocRef(collectionName: string, docId: string) {
  const store = getCollection(collectionName)

  return {
    id: docId,
    get: vi.fn(async () => {
      const data = store.get(docId)
      return {
        exists: !!data,
        data: () => data,
        id: docId,
      }
    }),
    set: vi.fn(async (data: DocumentData, options?: { merge?: boolean }) => {
      if (options?.merge) {
        const existing = store.get(docId) || {}
        store.set(docId, { ...existing, ...data, id: docId })
      } else {
        store.set(docId, { ...data, id: docId })
      }
    }),
    update: vi.fn(async (data: DocumentData) => {
      const existing = store.get(docId)
      if (!existing) {
        throw new Error(`Document ${docId} does not exist`)
      }
      store.set(docId, { ...existing, ...data })
    }),
    delete: vi.fn(async () => {
      store.delete(docId)
    }),
  }
}

// ============================================
// Mock Collection Reference
// ============================================
function createCollectionRef(collectionName: string) {
  const store = getCollection(collectionName)

  return {
    doc: (docId: string) => createDocRef(collectionName, docId),
    add: vi.fn(async (data: DocumentData) => {
      const id = `auto_${Date.now()}_${Math.random().toString(36).slice(2)}`
      store.set(id, { ...data, id })
      return { id }
    }),
    get: vi.fn(async () => {
      const docs = Array.from(store.entries()).map(([id, data]) => ({
        id,
        exists: true,
        data: () => data,
      }))
      return { docs, empty: docs.length === 0 }
    }),
    where: vi.fn(() => ({
      get: vi.fn(async () => {
        const docs = Array.from(store.entries()).map(([id, data]) => ({
          id,
          exists: true,
          data: () => data,
        }))
        return { docs, empty: docs.length === 0 }
      }),
      orderBy: vi.fn(() => ({
        limit: vi.fn(() => ({
          get: vi.fn(async () => {
            const docs = Array.from(store.entries())
              .slice(0, 10)
              .map(([id, data]) => ({
                id,
                exists: true,
                data: () => data,
              }))
            return { docs, empty: docs.length === 0 }
          }),
        })),
        get: vi.fn(async () => {
          const docs = Array.from(store.entries()).map(([id, data]) => ({
            id,
            exists: true,
            data: () => data,
          }))
          return { docs, empty: docs.length === 0 }
        }),
      })),
    })),
    orderBy: vi.fn(() => ({
      limit: vi.fn(() => ({
        get: vi.fn(async () => {
          const docs = Array.from(store.entries())
            .slice(0, 10)
            .map(([id, data]) => ({
              id,
              exists: true,
              data: () => data,
            }))
          return { docs, empty: docs.length === 0 }
        }),
      })),
    })),
  }
}

// ============================================
// Mock Transaction
// ============================================
const mockTransaction = {
  get: vi.fn(async (docRef: ReturnType<typeof createDocRef>) => docRef.get()),
  set: vi.fn(
    (
      docRef: ReturnType<typeof createDocRef>,
      data: DocumentData,
      options?: { merge?: boolean }
    ) => {
      docRef.set(data, options)
    }
  ),
  update: vi.fn((docRef: ReturnType<typeof createDocRef>, data: DocumentData) => {
    docRef.update(data)
  }),
  delete: vi.fn((docRef: ReturnType<typeof createDocRef>) => {
    docRef.delete()
  }),
}

// ============================================
// Mock Admin DB
// ============================================
export const adminDb = {
  collection: vi.fn((name: string) => createCollectionRef(name)),
  runTransaction: vi.fn(async (fn: (t: typeof mockTransaction) => Promise<unknown>) => {
    return fn(mockTransaction)
  }),
}

// ============================================
// Mock Admin Auth
// ============================================
export const adminAuth = {
  createSessionCookie: vi.fn(async (idToken: string, options: { expiresIn: number }) => {
    // Return a mock session cookie
    return `mock_session_${idToken}_${options.expiresIn}`
  }),
  verifySessionCookie: vi.fn(async (sessionCookie: string, checkRevoked: boolean) => {
    // Parse the mock session cookie
    if (sessionCookie.startsWith("mock_session_")) {
      return {
        uid: "test-user-uid",
        email: "test@example.com",
      }
    }
    throw new Error("Invalid session cookie")
  }),
  verifyIdToken: vi.fn(async (idToken: string) => {
    return {
      uid: "test-user-uid",
      email: "test@example.com",
    }
  }),
}

// ============================================
// Mock Admin Storage
// ============================================
export const adminStorage = {
  bucket: vi.fn(() => ({
    file: vi.fn((path: string) => ({
      getSignedUrl: vi.fn(async (options: { action: string; expires: number }) => {
        return [`https://storage.example.com/signed/${path}?expires=${options.expires}`]
      }),
      exists: vi.fn(async () => [true]),
      download: vi.fn(async () => [Buffer.from("mock file content")]),
    })),
    upload: vi.fn(async (localPath: string, options: { destination: string }) => {
      return [{ name: options.destination }]
    }),
  })),
}

// ============================================
// Mock FieldValue
// ============================================
export const FieldValue = {
  increment: (n: number) => ({ __increment: n }),
  arrayUnion: (...elements: unknown[]) => ({ __arrayUnion: elements }),
  arrayRemove: (...elements: unknown[]) => ({ __arrayRemove: elements }),
  delete: () => ({ __delete: true }),
  serverTimestamp: () => new Date(),
}

// ============================================
// Mock Timestamp
// ============================================
export const Timestamp = {
  now: () => ({ toDate: () => new Date(), seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 }),
  fromDate: (date: Date) => ({
    toDate: () => date,
    seconds: Math.floor(date.getTime() / 1000),
    nanoseconds: 0,
  }),
  fromMillis: (ms: number) => ({
    toDate: () => new Date(ms),
    seconds: Math.floor(ms / 1000),
    nanoseconds: 0,
  }),
}

export const isAdminInitialized = () => true

// Default export
export default { adminDb, adminAuth, adminStorage, isAdminInitialized }
