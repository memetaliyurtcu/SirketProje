import { NextResponse } from "next/server"
import { withEditorAuth, withAdminAuth, logAdminAction } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { FieldValue } from "firebase-admin/firestore"
import { createRevision } from "@/lib/revision"
import { revalidatePath } from "next/cache"
import { sanitizeHtml } from "@/lib/sanitize"

// GET /api/admin/publications/[id] - Get single publication (editor+)
export const GET = withEditorAuth(async (request, { params }) => {
  const { id } = await params

  const doc = await adminDb.collection("publications").doc(id).get()

  if (!doc.exists) {
    return NextResponse.json({ error: "Publication not found" }, { status: 404 })
  }

  const data = doc.data()
  const publication = {
    id: doc.id,
    ...data,
    createdAt: data?.createdAt?.toDate?.().toISOString() || data?.createdAt,
    updatedAt: data?.updatedAt?.toDate?.().toISOString() || data?.updatedAt,
  }

  return NextResponse.json({ publication })
})

// PUT /api/admin/publications/[id] - Update publication (editor+)
export const PUT = withEditorAuth(async (request, { params, user }) => {
  const { id } = await params
  
  try {
    const body = await request.json()

    // 1. Load current state
    const docRef = adminDb.collection("publications").doc(id)
    const beforeDoc = await docRef.get()
    
    if (!beforeDoc.exists) {
      return NextResponse.json({ error: "Publication not found" }, { status: 404 })
    }
    
    const beforeState = { id: beforeDoc.id, ...beforeDoc.data() } as Record<string, unknown>

    // 2. Prepare update data - remove undefined values and internal fields
    const { _commitMessage, ...updateFields } = body
    const updateData: Record<string, unknown> = {
      ...updateFields,
      content: updateFields.content !== undefined ? sanitizeHtml(updateFields.content) : undefined,
      updatedAt: FieldValue.serverTimestamp(),
    }
    
    // Remove undefined values which Firestore doesn't accept
    Object.keys(updateData).forEach(key => {
      if (updateData[key] === undefined) {
        delete updateData[key]
      }
    })
    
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
      targetType: "publication",
      targetId: id,
      action,
      before: beforeState,
      after: afterState,
      actor: user,
      message: _commitMessage,
      meta: { source: "admin-ui" }
    })

    // 6. Legacy audit log
    await logAdminAction(user, action, "publication", id, { title: updateFields.title })

    revalidatePath("/[locale]/publications", "page")
    if (updateFields?.slug) revalidatePath(`/[locale]/publications/${updateFields.slug}`, "page")

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error updating publication:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update publication" },
      { status: 500 }
    )
  }
})

// DELETE /api/admin/publications/[id] - Delete publication (admin only)
export const DELETE = withAdminAuth(async (request, { params, user }) => {
  const { id } = await params

  // 1. Load current state
  const docRef = adminDb.collection("publications").doc(id)
  const beforeDoc = await docRef.get()
  
  if (!beforeDoc.exists) {
    return NextResponse.json({ error: "Publication not found" }, { status: 404 })
  }
  
  const beforeState = { id: beforeDoc.id, ...beforeDoc.data() } as Record<string, unknown>
  const title = beforeState.title as string

  // 2. Delete
  await docRef.delete()

  // 3. Create revision
  await createRevision({
    targetType: "publication",
    targetId: id,
    action: "delete",
    before: beforeState,
    after: null,
    actor: user,
    meta: { source: "admin-ui" }
  })

  // 4. Legacy audit log
  await logAdminAction(user, "delete", "publication", id, { title })

  revalidatePath("/[locale]/publications", "page")
  if (beforeState?.slug) revalidatePath(`/[locale]/publications/${beforeState.slug as string}`, "page")

  return NextResponse.json({ success: true })
})
