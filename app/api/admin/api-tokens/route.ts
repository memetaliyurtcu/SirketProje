import { NextResponse } from "next/server"
import { withAdminAuth } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { createApiToken } from "@/lib/api-token"
import { z } from "zod"

const CreateTokenSchema = z.object({
  name: z.string().min(1).max(64),
  role: z.enum(["admin", "editor"]),
})

// GET /api/admin/api-tokens — list all tokens (admin only)
export const GET = withAdminAuth(async () => {
  const snapshot = await adminDb
    .collection("apiTokens")
    .orderBy("createdAt", "desc")
    .get()

  const tokens = snapshot.docs.map((doc) => {
    const data = doc.data()
    return {
      id: doc.id,
      name: data.name,
      role: data.role,
      isActive: data.isActive,
      createdByUid: data.createdByUid,
      createdAt: data.createdAt?.toDate?.().toISOString() ?? null,
      lastUsedAt: data.lastUsedAt?.toDate?.().toISOString() ?? null,
      // Never return hash
    }
  })

  return NextResponse.json({ tokens })
})

// POST /api/admin/api-tokens — create a new token (admin only)
export const POST = withAdminAuth(async (request, { user }) => {
  const body = await request.json()
  const parsed = CreateTokenSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", details: parsed.error.flatten() }, { status: 400 })
  }

  const { name, role } = parsed.data
  const { token, id } = await createApiToken(name, role, user.uid)

  return NextResponse.json({
    success: true,
    id,
    token,
    warning: "Store this token securely — it will not be shown again.",
  }, { status: 201 })
})
