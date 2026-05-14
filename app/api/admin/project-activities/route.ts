import { NextResponse } from "next/server"
import { withEditorAuth, logAdminAction } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { Timestamp, FieldValue } from "firebase-admin/firestore"
import { createRevision } from "@/lib/revision"
import { revalidatePath } from "next/cache"

// GET /api/admin/project-activities - List all project activities (editor+)
export const GET = withEditorAuth(async () => {
  const snapshot = await adminDb.collection("projectActivities").orderBy("date", "desc").get()

  const activities = snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
    date: doc.data().date?.toDate?.().toISOString() || doc.data().date,
    endDate: doc.data().endDate?.toDate?.().toISOString() || doc.data().endDate,
    createdAt: doc.data().createdAt?.toDate?.().toISOString() || doc.data().createdAt,
    updatedAt: doc.data().updatedAt?.toDate?.().toISOString() || doc.data().updatedAt,
  }))

  return NextResponse.json({ activities })
})

// POST /api/admin/project-activities - Create activity (editor+)
export const POST = withEditorAuth(async (request, { user }) => {
  const body = await request.json()

  const activityData = {
    ...body,
    date: body.date ? Timestamp.fromDate(new Date(body.date)) : Timestamp.now(),
    endDate: body.endDate ? Timestamp.fromDate(new Date(body.endDate)) : null,
    status: body.status || "draft",
    underDevelopment: body.underDevelopment || false,
    gallery: body.gallery || [],
    attachments: body.attachments || [],
    content: body.content || [],
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  }

  // 1. Create document
  const docRef = await adminDb.collection("projectActivities").add(activityData)

  // 2. Read back created state
  const afterDoc = await docRef.get()
  const afterState = { id: afterDoc.id, ...afterDoc.data() } as Record<string, unknown>

  // 3. Create revision
  await createRevision({
    targetType: "projectActivity",
    targetId: docRef.id,
    action: "create",
    before: null,
    after: afterState,
    actor: user,
    message: body._commitMessage,
    meta: { source: "admin-ui" }
  })

  // 4. Legacy audit log
  await logAdminAction(user, "create", "projectActivity", docRef.id, { title: body.title })

  revalidatePath("/[locale]/project-activity", "page")

  return NextResponse.json({ id: docRef.id, success: true })
})
