import { NextResponse } from "next/server"
import { withEditorAuth, withAdminAuth, logAdminAction } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { Timestamp, FieldValue } from "firebase-admin/firestore"
import { createRevision } from "@/lib/revision"
import { revalidatePath } from "next/cache"
import { sanitizeHtml } from "@/lib/sanitize"

// GET /api/admin/events/[id] - Get single event (editor+)
export const GET = withEditorAuth(async (request, { params }) => {
  const { id } = await params

  const doc = await adminDb.collection("events").doc(id).get()

  if (!doc.exists) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 })
  }

  const data = doc.data()
  const event = {
    id: doc.id,
    ...data,
    date: data?.date?.toDate?.().toISOString() || data?.date,
    endDate: data?.endDate?.toDate?.().toISOString() || data?.endDate,
    createdAt: data?.createdAt?.toDate?.().toISOString() || data?.createdAt,
    updatedAt: data?.updatedAt?.toDate?.().toISOString() || data?.updatedAt,
  }

  return NextResponse.json({ event })
})

// PUT /api/admin/events/[id] - Update event (editor+)
export const PUT = withEditorAuth(async (request, { params, user }) => {
  const { id } = await params
  const body = await request.json()

  // 1. Load current state
  const docRef = adminDb.collection("events").doc(id)
  const beforeDoc = await docRef.get()
  
  if (!beforeDoc.exists) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 })
  }
  
  const beforeState = { id: beforeDoc.id, ...beforeDoc.data() } as Record<string, unknown>

  // 2. Prepare update
  const updateData: Record<string, unknown> = {
    ...body,
    date: body.date ? Timestamp.fromDate(new Date(body.date)) : undefined,
    endDate: body.endDate ? Timestamp.fromDate(new Date(body.endDate)) : null,
    content: body.content !== undefined ? sanitizeHtml(body.content) : undefined,
    updatedAt: FieldValue.serverTimestamp(),
  }

  // Remove undefined fields
  Object.keys(updateData).forEach((key) => {
    if (updateData[key] === undefined) delete updateData[key]
  })

  // 3. Apply update
  await docRef.update(updateData)

  // 4. Read back updated state
  const afterDoc = await docRef.get()
  const afterState = { id: afterDoc.id, ...afterDoc.data() } as Record<string, unknown>

  // 5. Determine action
  let action: "update" | "publish" | "unpublish" = "update"
  if (beforeState.status !== afterState.status) {
    if (afterState.status === "published") action = "publish"
    else if (afterState.status === "draft") action = "unpublish"
  }

  // 6. Create revision
  await createRevision({
    targetType: "event",
    targetId: id,
    action,
    before: beforeState,
    after: afterState,
    actor: user,
    message: body._commitMessage,
    meta: { source: "admin-ui" }
  })

  // 7. Legacy audit log
  await logAdminAction(user, action, "event", id, { title: body.title })

  revalidatePath("/[locale]/events", "page")
  if (body?.slug) revalidatePath(`/[locale]/events/${body.slug}`, "page")

  return NextResponse.json({ success: true })
})

// DELETE /api/admin/events/[id] - Delete event (admin only)
export const DELETE = withAdminAuth(async (request, { params, user }) => {
  const { id } = await params

  // 1. Load current state
  const docRef = adminDb.collection("events").doc(id)
  const beforeDoc = await docRef.get()
  
  if (!beforeDoc.exists) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 })
  }
  
  const beforeState = { id: beforeDoc.id, ...beforeDoc.data() } as Record<string, unknown>
  const title = beforeState.title as string

  // 2. Delete
  await docRef.delete()

  // 3. Create revision
  await createRevision({
    targetType: "event",
    targetId: id,
    action: "delete",
    before: beforeState,
    after: null,
    actor: user,
    meta: { source: "admin-ui" }
  })

  // 4. Legacy audit log
  await logAdminAction(user, "delete", "event", id, { title })

  revalidatePath("/[locale]/events", "page")
  if (beforeState?.slug) revalidatePath(`/[locale]/events/${beforeState.slug as string}`, "page")

  return NextResponse.json({ success: true })
})
