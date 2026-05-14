import { type NextRequest, NextResponse } from "next/server"
import { withEditorAuth } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { Timestamp } from "firebase-admin/firestore"

const LOCK_TTL_SECONDS = 30 * 60 // 30 minutes
const LOCK_COLLECTION = "contentLocks"

function lockId(targetType: string, targetId: string) {
  return `${targetType}_${targetId}`
}

// GET /api/admin/lock?targetType=event&targetId=abc123
// Returns lock status without requiring auth (so read-only UIs can check)
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const targetType = searchParams.get("targetType")
  const targetId = searchParams.get("targetId")

  if (!targetType || !targetId) {
    return NextResponse.json({ error: "targetType and targetId are required" }, { status: 400 })
  }

  const doc = await adminDb.collection(LOCK_COLLECTION).doc(lockId(targetType, targetId)).get()

  if (!doc.exists) {
    return NextResponse.json({ locked: false })
  }

  const lock = doc.data()!
  const expiresAt = (lock.expiresAt as Timestamp).toDate()

  if (expiresAt < new Date()) {
    // Expired — clean it up lazily
    void doc.ref.delete()
    return NextResponse.json({ locked: false })
  }

  return NextResponse.json({
    locked: true,
    lockedByUid: lock.lockedByUid as string,
    lockedByEmail: lock.lockedByEmail as string,
    lockedAt: (lock.lockedAt as Timestamp).toDate().toISOString(),
    expiresAt: expiresAt.toISOString(),
  })
}

// POST /api/admin/lock — acquire or refresh a lock
// Body: { targetType, targetId }
export const POST = withEditorAuth(async (request, { user }) => {
  const { targetType, targetId } = await request.json()

  if (!targetType || !targetId) {
    return NextResponse.json({ error: "targetType and targetId are required" }, { status: 400 })
  }

  const docRef = adminDb.collection(LOCK_COLLECTION).doc(lockId(targetType, targetId))
  const now = new Date()
  const expiresAt = new Date(now.getTime() + LOCK_TTL_SECONDS * 1000)

  const existing = await docRef.get()

  if (existing.exists) {
    const lock = existing.data()!
    const lockExpiresAt = (lock.expiresAt as Timestamp).toDate()
    const lockedByUid = lock.lockedByUid as string

    // Allow re-acquisition if: lock is expired, or the same user holds it
    if (lockExpiresAt >= now && lockedByUid !== user.uid) {
      return NextResponse.json(
        {
          locked: true,
          lockedByEmail: lock.lockedByEmail as string,
          expiresAt: lockExpiresAt.toISOString(),
        },
        { status: 409 },
      )
    }
  }

  await docRef.set({
    targetType,
    targetId,
    lockedByUid: user.uid,
    lockedByEmail: user.email,
    lockedAt: Timestamp.fromDate(now),
    expiresAt: Timestamp.fromDate(expiresAt),
  })

  return NextResponse.json({ success: true, expiresAt: expiresAt.toISOString() })
})

// DELETE /api/admin/lock — release a lock
// Body: { targetType, targetId }
export const DELETE = withEditorAuth(async (request, { user }) => {
  const { targetType, targetId } = await request.json()

  if (!targetType || !targetId) {
    return NextResponse.json({ error: "targetType and targetId are required" }, { status: 400 })
  }

  const docRef = adminDb.collection(LOCK_COLLECTION).doc(lockId(targetType, targetId))
  const existing = await docRef.get()

  if (!existing.exists) {
    return NextResponse.json({ success: true }) // already gone
  }

  const lock = existing.data()!
  if (lock.lockedByUid !== user.uid) {
    // Admins can forcibly release any lock
    if (user.role !== "admin") {
      return NextResponse.json({ error: "Cannot release a lock held by another user" }, { status: 403 })
    }
  }

  await docRef.delete()
  return NextResponse.json({ success: true })
})
