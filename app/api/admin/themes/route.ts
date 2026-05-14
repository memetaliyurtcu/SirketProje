import { NextResponse } from "next/server"
import { withAdminAuth, logAdminAction } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"
import { FieldValue } from "firebase-admin/firestore"
import { revalidatePath } from "next/cache"
import type { CustomTheme } from "@/lib/themes"

const SETTINGS_DOC_ID = "general"

// GET /api/admin/themes — read current appearance settings
export const GET = withAdminAuth(async () => {
  const doc = await adminDb.collection("siteSettings").doc(SETTINGS_DOC_ID).get()
  const data = doc.data()
  return NextResponse.json({
    activeThemeId: data?.appearance?.activeThemeId ?? "forest",
    customThemes: data?.appearance?.customThemes ?? [],
  })
})

// PUT /api/admin/themes — save appearance settings
export const PUT = withAdminAuth(async (request, { user }) => {
  const body = (await request.json()) as {
    activeThemeId?: string
    customThemes?: CustomTheme[]
  }

  const docRef = adminDb.collection("siteSettings").doc(SETTINGS_DOC_ID)

  await docRef.set(
    {
      appearance: {
        activeThemeId: body.activeThemeId ?? "forest",
        customThemes: body.customThemes ?? [],
      },
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  )

  await logAdminAction(user, "update", "siteSetting", "appearance", {
    activeThemeId: body.activeThemeId,
  })

  revalidatePath("/", "layout")

  return NextResponse.json({ success: true })
})
