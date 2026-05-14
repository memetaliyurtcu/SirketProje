import { NextResponse } from "next/server"
import { withEditorAuth, withAdminAuth, logAdminAction } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { FieldValue } from "firebase-admin/firestore"
import { createRevision } from "@/lib/revision"
import { revalidatePath } from "next/cache"

// GET /api/admin/pages/[id] - Get single page (editor+)
export const GET = withEditorAuth(async (request, { params }) => {
  const { id } = await params

  const doc = await adminDb.collection("sitePages").doc(id).get()

  if (!doc.exists) {
    return NextResponse.json({ error: "Page not found" }, { status: 404 })
  }

  const data = doc.data()
  const page = {
    id: doc.id,
    ...data,
    createdAt: data?.createdAt?.toDate?.().toISOString() || data?.createdAt,
    updatedAt: data?.updatedAt?.toDate?.().toISOString() || data?.updatedAt,
  }

  return NextResponse.json({ page })
})

// PUT /api/admin/pages/[id] - Update page (editor+)
export const PUT = withEditorAuth(async (request, { params, user }) => {
  const { id } = await params
  const body = await request.json()

  // 1. Load current state
  const docRef = adminDb.collection("sitePages").doc(id)
  const beforeDoc = await docRef.get()
  
  if (!beforeDoc.exists) {
    return NextResponse.json({ error: "Page not found" }, { status: 404 })
  }
  
  const beforeState = { id: beforeDoc.id, ...beforeDoc.data() } as Record<string, unknown>

  // 2. Apply update
  const updateData = {
    ...body,
    updatedAt: FieldValue.serverTimestamp(),
  }
  await docRef.update(updateData)

  // 3. Read back updated state
  const afterDoc = await docRef.get()
  const afterState = { id: afterDoc.id, ...afterDoc.data() } as Record<string, unknown>

  // 4. Determine action
  let action: "update" | "publish" | "unpublish" = "update"
  if (beforeState.status !== afterState.status) {
    if (afterState.status === "published") action = "publish"
    else if (afterState.status === "draft") action = "unpublish"
  }

  // 5. Create revision
  await createRevision({
    targetType: "sitePage",
    targetId: id,
    action,
    before: beforeState,
    after: afterState,
    actor: user,
    message: body._commitMessage,
    meta: { source: "admin-ui" }
  })

  // 6. Legacy audit log
  await logAdminAction(user, action, "sitePage", id, { title: body.title, slug: body.slug })

  revalidatePath("/[locale]", "layout")
  if (body?.slug) revalidatePath(`/[locale]/${body.slug}`, "page")

  return NextResponse.json({ success: true })
})

// DELETE /api/admin/pages/[id] - Delete page (admin only)
export const DELETE = withAdminAuth(async (request, { params, user }) => {
  const { id } = await params

  // 1. Load current state
  const docRef = adminDb.collection("sitePages").doc(id)
  const beforeDoc = await docRef.get()
  
  if (!beforeDoc.exists) {
    return NextResponse.json({ error: "Page not found" }, { status: 404 })
  }
  
  const beforeState = { id: beforeDoc.id, ...beforeDoc.data() } as Record<string, unknown>
  const title = beforeState.title as string

  // 2. Delete
  await docRef.delete()

  // 3. Create revision
  await createRevision({
    targetType: "sitePage",
    targetId: id,
    action: "delete",
    before: beforeState,
    after: null,
    actor: user,
    meta: { source: "admin-ui" }
  })

  // 4. Legacy audit log
  await logAdminAction(user, "delete", "sitePage", id, { title })

  revalidatePath("/[locale]", "layout")

  return NextResponse.json({ success: true })
})
