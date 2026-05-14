import { NextResponse } from "next/server"
import { withEditorAuth, logAdminAction } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { FieldValue } from "firebase-admin/firestore"
import { createRevision } from "@/lib/revision"
import { revalidatePath } from "next/cache"
import { sanitizeHtml } from "@/lib/sanitize"

// GET /api/admin/publications - List all publications (editor+)
export const GET = withEditorAuth(async () => {
  const snapshot = await adminDb.collection("publications").orderBy("createdAt", "desc").get()

  const publications = snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
    createdAt: doc.data().createdAt?.toDate?.().toISOString() || doc.data().createdAt,
    updatedAt: doc.data().updatedAt?.toDate?.().toISOString() || doc.data().updatedAt,
  }))

  return NextResponse.json({ publications })
})

// POST /api/admin/publications - Create publication (editor+)
export const POST = withEditorAuth(async (request, { user }) => {
  const body = await request.json()

  const publicationData = {
    ...body,
    content: body.content ? sanitizeHtml(body.content) : undefined,
    authors: body.authors || [],
    keywords: body.keywords || [],
    tags: body.tags || [],
    status: body.status || "draft",
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  }

  // 1. Create document
  const docRef = await adminDb.collection("publications").add(publicationData)

  // 2. Read back created state
  const afterDoc = await docRef.get()
  const afterState = { id: afterDoc.id, ...afterDoc.data() } as Record<string, unknown>

  // 3. Create revision
  await createRevision({
    targetType: "publication",
    targetId: docRef.id,
    action: "create",
    before: null,
    after: afterState,
    actor: user,
    message: body._commitMessage,
    meta: { source: "admin-ui" }
  })

  // 4. Legacy audit log
  await logAdminAction(user, "create", "publication", docRef.id, { title: body.title })

  revalidatePath("/[locale]/publications", "page")

  return NextResponse.json({ id: docRef.id, success: true })
})
