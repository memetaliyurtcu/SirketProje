import { NextResponse } from "next/server"
import { withEditorAuth, withAdminAuth, logAdminAction } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { FieldValue } from "firebase-admin/firestore"
import { createRevision } from "@/lib/revision"
import { revalidatePath } from "next/cache"

// GET /api/admin/downloads/[id] - Get single download (editor+)
export const GET = withEditorAuth(async (request, { params }) => {
  const { id } = await params

  const doc = await adminDb.collection("downloads").doc(id).get()

  if (!doc.exists) {
    return NextResponse.json({ error: "Download not found" }, { status: 404 })
  }

  const data = doc.data()
  const download = {
    id: doc.id,
    ...data,
    createdAt: data?.createdAt?.toDate?.().toISOString() || data?.createdAt,
    updatedAt: data?.updatedAt?.toDate?.().toISOString() || data?.updatedAt,
  }

  return NextResponse.json({ download })
})

// PUT /api/admin/downloads/[id] - Update download (editor+)
export const PUT = withEditorAuth(async (request, { params, user }) => {
  const { id } = await params
  const body = await request.json()

  // 1. Load current state (before)
  const docRef = adminDb.collection("downloads").doc(id)
  const beforeDoc = await docRef.get()
  
  if (!beforeDoc.exists) {
    return NextResponse.json({ error: "Download not found" }, { status: 404 })
  }
  
  const beforeState = { id: beforeDoc.id, ...beforeDoc.data() } as Record<string, unknown>

  // 2. Prepare update
  const updateData = {
    ...body,
    updatedAt: FieldValue.serverTimestamp(),
  }

  // 3. Apply update
  await docRef.update(updateData)

  // 4. Read back updated state (after)
  const afterDoc = await docRef.get()
  const afterState = { id: afterDoc.id, ...afterDoc.data() } as Record<string, unknown>

  // 5. Determine action (publish/unpublish/update)
  let action: "update" | "publish" | "unpublish" = "update"
  if (beforeState.status !== afterState.status) {
    if (afterState.status === "published") action = "publish"
    else if (afterState.status === "draft") action = "unpublish"
  }

  // 6. Create revision
  await createRevision({
    targetType: "download",
    targetId: id,
    action,
    before: beforeState,
    after: afterState,
    actor: user,
    message: body._commitMessage, // Optional commit message from client
    meta: { source: "admin-ui" }
  })

  // 7. Legacy audit log (keeping for backward compatibility)
  await logAdminAction(user, action, "download", id, { title: body.title })

  revalidatePath("/[locale]/downloads", "page")

  return NextResponse.json({ success: true })
})

// DELETE /api/admin/downloads/[id] - Delete download (admin only)
export const DELETE = withAdminAuth(async (request, { params, user }) => {
  const { id } = await params

  // 1. Load current state (before)
  const docRef = adminDb.collection("downloads").doc(id)
  const beforeDoc = await docRef.get()
  
  if (!beforeDoc.exists) {
    return NextResponse.json({ error: "Download not found" }, { status: 404 })
  }
  
  const beforeState = { id: beforeDoc.id, ...beforeDoc.data() } as Record<string, unknown>
  const title = beforeState.title as string

  // 2. Delete document
  await docRef.delete()

  // 3. Create revision
  await createRevision({
    targetType: "download",
    targetId: id,
    action: "delete",
    before: beforeState,
    after: null,
    actor: user,
    meta: { source: "admin-ui" }
  })

  // 4. Legacy audit log
  await logAdminAction(user, "delete", "download", id, { title })

  revalidatePath("/[locale]/downloads", "page")

  return NextResponse.json({ success: true })
})
