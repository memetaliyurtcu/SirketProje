import { NextResponse } from "next/server"
import { withEditorAuth, logAdminAction } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { FieldValue } from "firebase-admin/firestore"
import { createRevision } from "@/lib/revision"
import { revalidatePath } from "next/cache"

// GET /api/admin/partners - List all partners (editor+)
export const GET = withEditorAuth(async () => {
  const snapshot = await adminDb.collection("partners").orderBy("order", "asc").get()

  const partners = snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
    createdAt: doc.data().createdAt?.toDate?.().toISOString() || doc.data().createdAt,
    updatedAt: doc.data().updatedAt?.toDate?.().toISOString() || doc.data().updatedAt,
  }))

  return NextResponse.json({ partners })
})

// POST /api/admin/partners - Create partner (editor+)
export const POST = withEditorAuth(async (request, { user }) => {
  const body = await request.json()

  const partnerData = {
    ...body,
    tags: body.tags || [],
    order: body.order || 0,
    status: body.status || "draft",
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  }

  // 1. Create document
  const docRef = await adminDb.collection("partners").add(partnerData)

  // 2. Read back created state
  const afterDoc = await docRef.get()
  const afterState = { id: afterDoc.id, ...afterDoc.data() } as Record<string, unknown>

  // 3. Create revision
  await createRevision({
    targetType: "partner",
    targetId: docRef.id,
    action: "create",
    before: null,
    after: afterState,
    actor: user,
    message: body._commitMessage,
    meta: { source: "admin-ui" }
  })

  // 4. Legacy audit log
  await logAdminAction(user, "create", "partner", docRef.id, { name: body.name })

  revalidatePath("/[locale]/about-project", "page")
  revalidatePath("/[locale]", "page")

  return NextResponse.json({ id: docRef.id, success: true })
})
