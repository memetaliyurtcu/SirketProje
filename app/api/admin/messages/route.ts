import { NextResponse } from "next/server"
import { withEditorAuth } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"

// GET /api/admin/messages - List all contact messages (editor+)
export const GET = withEditorAuth(async () => {
  const snapshot = await adminDb.collection("contactMessages").orderBy("createdAt", "desc").get()

  const messages = snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
    createdAt: doc.data().createdAt?.toDate?.().toISOString() || doc.data().createdAt,
  }))

  return NextResponse.json({ messages })
})
