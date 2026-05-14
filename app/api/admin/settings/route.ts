import { NextResponse } from "next/server"
import { withEditorAuth, withAdminAuth, logAdminAction } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { FieldValue } from "firebase-admin/firestore"
import { createRevision } from "@/lib/revision"
import { revalidatePath } from "next/cache"

const SETTINGS_DOC_ID = "general"

// GET /api/admin/settings - Get site settings (editor+)
export const GET = withEditorAuth(async () => {
  const doc = await adminDb.collection("siteSettings").doc(SETTINGS_DOC_ID).get()

  if (!doc.exists) {
    return NextResponse.json({ settings: null })
  }

  const data = doc.data()
  return NextResponse.json({
    settings: {
      id: doc.id,
      ...data,
      updatedAt: data?.updatedAt?.toDate?.().toISOString() || data?.updatedAt,
    }
  })
})

// PUT /api/admin/settings - Update site settings (admin only)
export const PUT = withAdminAuth(async (request, { user }) => {
  const body = await request.json()

  // 1. Load current state
  const docRef = adminDb.collection("siteSettings").doc(SETTINGS_DOC_ID)
  const beforeDoc = await docRef.get()
  
  const beforeState = beforeDoc.exists 
    ? { id: beforeDoc.id, ...beforeDoc.data() } as Record<string, unknown>
    : null

  // 2. Apply update
  const updateData = {
    ...body,
    updatedAt: FieldValue.serverTimestamp(),
  }
  
  await docRef.set(updateData, { merge: true })

  // 3. Read back updated state
  const afterDoc = await docRef.get()
  const afterState = { id: afterDoc.id, ...afterDoc.data() } as Record<string, unknown>

  // 4. Create revision
  await createRevision({
    targetType: "siteSetting",
    targetId: SETTINGS_DOC_ID,
    action: beforeState ? "update" : "create",
    before: beforeState,
    after: afterState,
    actor: user,
    message: body._commitMessage || "Updated site settings",
    meta: { source: "admin-ui" }
  })

  // 5. Legacy audit log
  await logAdminAction(user, "update", "siteSetting", SETTINGS_DOC_ID, {
    changedFields: Object.keys(body).filter(k => k !== "_commitMessage")
  })

  revalidatePath("/", "layout")

  return NextResponse.json({ success: true })
})
