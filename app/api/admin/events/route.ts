import { NextResponse } from "next/server"
import { withEditorAuth, logAdminAction } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { Timestamp, FieldValue } from "firebase-admin/firestore"
import { createRevision } from "@/lib/revision"
import { revalidatePath } from "next/cache"
import { sanitizeHtml } from "@/lib/sanitize"
import { dispatchWebhook } from "@/lib/webhooks"

// GET /api/admin/events - List all events (editor+)
export const GET = withEditorAuth(async () => {
  const snapshot = await adminDb.collection("events").orderBy("createdAt", "desc").get()

  const events = snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
    date: doc.data().date?.toDate?.().toISOString() || doc.data().date,
    endDate: doc.data().endDate?.toDate?.().toISOString() || doc.data().endDate,
    createdAt: doc.data().createdAt?.toDate?.().toISOString() || doc.data().createdAt,
    updatedAt: doc.data().updatedAt?.toDate?.().toISOString() || doc.data().updatedAt,
  }))

  return NextResponse.json({ events })
})

// POST /api/admin/events - Create event (editor+)
export const POST = withEditorAuth(async (request, { user }) => {
  const body = await request.json()

  const eventData = {
    ...body,
    date: body.date ? Timestamp.fromDate(new Date(body.date)) : Timestamp.now(),
    endDate: body.endDate ? Timestamp.fromDate(new Date(body.endDate)) : null,
    status: body.status || "draft",
    gallery: body.gallery || [],
    attachments: body.attachments || [],
    content: body.content ? sanitizeHtml(body.content) : "",
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  }

  // 1. Create document
  const docRef = await adminDb.collection("events").add(eventData)

  // 2. Read back created state
  const afterDoc = await docRef.get()
  const afterState = { id: afterDoc.id, ...afterDoc.data() } as Record<string, unknown>

  // 3. Create revision
  await createRevision({
    targetType: "event",
    targetId: docRef.id,
    action: "create",
    before: null,
    after: afterState,
    actor: user,
    message: body._commitMessage,
    meta: { source: "admin-ui" }
  })

  // 4. Legacy audit log
  await logAdminAction(user, "create", "event", docRef.id, { title: body.title })

  revalidatePath("/[locale]/events", "page")
  dispatchWebhook("event.created", { id: docRef.id, title: body.title, status: body.status || "draft" })

  return NextResponse.json({ id: docRef.id, success: true })
})
