import { NextResponse } from "next/server"
import { withEditorAuth, logAdminAction } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { FieldValue } from "firebase-admin/firestore"
import { createRevision } from "@/lib/revision"
import { revalidatePath } from "next/cache"

// GET /api/admin/downloads - List all downloads (editor+)
export const GET = withEditorAuth(async () => {
  const snapshot = await adminDb.collection("downloads").orderBy("createdAt", "desc").get()

  const downloads = snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
    createdAt: doc.data().createdAt?.toDate?.().toISOString() || doc.data().createdAt,
    updatedAt: doc.data().updatedAt?.toDate?.().toISOString() || doc.data().updatedAt,
  }))

  return NextResponse.json({ downloads })
})

// POST /api/admin/downloads - Create download (editor+)
export const POST = withEditorAuth(async (request, { user }) => {
  const body = await request.json()

  const downloadData = {
    ...body,
    downloadCount: 0,
    status: body.status || "draft",
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  }

  // 1. Create document
  const docRef = await adminDb.collection("downloads").add(downloadData)

  // 2. Read back the created document (after state)
  const afterDoc = await docRef.get()
  const afterState = { id: afterDoc.id, ...afterDoc.data() } as Record<string, unknown>

  // 3. Create revision (before = null for create)
  await createRevision({
    targetType: "download",
    targetId: docRef.id,
    action: "create",
    before: null,
    after: afterState,
    actor: user,
    message: body._commitMessage,
    meta: { source: "admin-ui" }
  })

  // 4. Legacy audit log
  await logAdminAction(user, "create", "download", docRef.id, { title: body.title })

  revalidatePath("/[locale]/downloads", "page")

  return NextResponse.json({ id: docRef.id, success: true })
})
