import { NextResponse } from "next/server"
import { withAdminAuth } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { revalidateTag } from "next/cache"
import { getEnabledFeatures, getEnabledModules } from "@/modules/registry"

// GET /api/admin/feature-flags — returns static (registry) + Firestore overrides
export const GET = withAdminAuth(async () => {
  const staticFeatures = getEnabledFeatures()
  const staticModules = getEnabledModules().map((m) => m.id)

  const doc = await adminDb.collection("settings").doc("featureFlags").get()
  const overrides: Record<string, boolean> = doc.exists
    ? (doc.data() as Record<string, boolean>)
    : {}

  return NextResponse.json({ staticFeatures, staticModules, overrides })
})

// PUT /api/admin/feature-flags — save Firestore overrides (admin only)
// Body: { [flagName: string]: boolean }
// Note: changes take effect on next server restart (static registry is
// memoised at process start). The Firestore doc is the source of truth
// for the runtime-flags cache used by async consumers.
export const PUT = withAdminAuth(async (request) => {
  const body = await request.json()
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return NextResponse.json({ error: "Body must be a flag→boolean map" }, { status: 400 })
  }

  const flags: Record<string, boolean> = {}
  for (const [key, val] of Object.entries(body)) {
    if (typeof val === "boolean") flags[key] = val
  }

  await adminDb.collection("settings").doc("featureFlags").set(flags)
  revalidateTag("feature-flags", {})

  return NextResponse.json({ success: true })
})
