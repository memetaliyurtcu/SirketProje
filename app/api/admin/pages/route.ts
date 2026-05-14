import { NextResponse } from "next/server"
import { withEditorAuth, logAdminAction } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { FieldValue } from "firebase-admin/firestore"
import { createRevision } from "@/lib/revision"
import { revalidatePath } from "next/cache"

// GET /api/admin/pages - List all site pages (editor+)
export const GET = withEditorAuth(async () => {
  const snapshot = await adminDb.collection("sitePages").orderBy("updatedAt", "desc").get()

  const pages = snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
    createdAt: doc.data().createdAt?.toDate?.().toISOString() || doc.data().createdAt,
    updatedAt: doc.data().updatedAt?.toDate?.().toISOString() || doc.data().updatedAt,
  }))

  return NextResponse.json({ pages })
})

// POST /api/admin/pages - Create page (editor+)
export const POST = withEditorAuth(async (request, { user }) => {
  const body = await request.json()

  const pageData = {
    ...body,
    status: body.status || "draft",
    underDevelopment: body.underDevelopment || false,
    blocks: body.blocks || [],
    content: body.content || null,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  }

  // 1. Create document
  const docRef = await adminDb.collection("sitePages").add(pageData)

  // 2. Read back created state
  const afterDoc = await docRef.get()
  const afterState = { id: afterDoc.id, ...afterDoc.data() } as Record<string, unknown>

  // 3. Create revision
  await createRevision({
    targetType: "sitePage",
    targetId: docRef.id,
    action: "create",
    before: null,
    after: afterState,
    actor: user,
    message: body._commitMessage,
    meta: { source: "admin-ui" }
  })

  // 4. Legacy audit log
  await logAdminAction(user, "create", "sitePage", docRef.id, { title: body.title, slug: body.slug })

  revalidatePath("/[locale]", "layout")

  return NextResponse.json({ id: docRef.id, success: true })
})
