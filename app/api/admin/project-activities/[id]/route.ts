import { NextResponse } from "next/server"
import { withEditorAuth, withAdminAuth, logAdminAction } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { Timestamp, FieldValue } from "firebase-admin/firestore"
import { createRevision } from "@/lib/revision"
import { revalidatePath } from "next/cache"

// GET /api/admin/project-activities/[id] - Get single activity (editor+)
export const GET = withEditorAuth(async (request, { params }) => {
  const { id } = await params

  const doc = await adminDb.collection("projectActivities").doc(id).get()

  if (!doc.exists) {
    return NextResponse.json({ error: "Activity not found" }, { status: 404 })
  }

  const data = doc.data()
  const activity = {
    id: doc.id,
    ...data,
    date: data?.date?.toDate?.().toISOString() || data?.date,
    endDate: data?.endDate?.toDate?.().toISOString() || data?.endDate,
    createdAt: data?.createdAt?.toDate?.().toISOString() || data?.createdAt,
    updatedAt: data?.updatedAt?.toDate?.().toISOString() || data?.updatedAt,
  }

  return NextResponse.json({ activity })
})

// PUT /api/admin/project-activities/[id] - Update activity (editor+)
export const PUT = withEditorAuth(async (request, { params, user }) => {
  const { id } = await params
  const body = await request.json()

  // 1. Load current state
  const docRef = adminDb.collection("projectActivities").doc(id)
  const beforeDoc = await docRef.get()
  
  if (!beforeDoc.exists) {
    return NextResponse.json({ error: "Activity not found" }, { status: 404 })
  }
  
  const beforeState = { id: beforeDoc.id, ...beforeDoc.data() } as Record<string, unknown>

  // 2. Prepare update
  const updateData: Record<string, unknown> = {
    ...body,
    date: body.date ? Timestamp.fromDate(new Date(body.date)) : undefined,
    endDate: body.endDate ? Timestamp.fromDate(new Date(body.endDate)) : null,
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
    targetType: "projectActivity",
    targetId: id,
    action,
    before: beforeState,
    after: afterState,
    actor: user,
    message: body._commitMessage,
    meta: { source: "admin-ui" }
  })

  // 7. Legacy audit log
  await logAdminAction(user, action, "projectActivity", id, { title: body.title })

  revalidatePath("/[locale]/project-activity", "page")
  if (body?.slug) revalidatePath(`/[locale]/project-activity/${body.slug}`, "page")

  return NextResponse.json({ success: true })
})

// DELETE /api/admin/project-activities/[id] - Delete activity (admin only)
export const DELETE = withAdminAuth(async (request, { params, user }) => {
  const { id } = await params

  // 1. Load current state
  const docRef = adminDb.collection("projectActivities").doc(id)
  const beforeDoc = await docRef.get()
  
  if (!beforeDoc.exists) {
    return NextResponse.json({ error: "Activity not found" }, { status: 404 })
  }
  
  const beforeState = { id: beforeDoc.id, ...beforeDoc.data() } as Record<string, unknown>
  const title = beforeState.title as string

  // 2. Delete
  await docRef.delete()

  // 3. Create revision
  await createRevision({
    targetType: "projectActivity",
    targetId: id,
    action: "delete",
    before: beforeState,
    after: null,
    actor: user,
    meta: { source: "admin-ui" }
  })

  // 4. Legacy audit log
  await logAdminAction(user, "delete", "projectActivity", id, { title })

  revalidatePath("/[locale]/project-activity", "page")

  return NextResponse.json({ success: true })
})
