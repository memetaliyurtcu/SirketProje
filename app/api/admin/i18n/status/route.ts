import { NextResponse } from "next/server"
import { withEditorAuth } from "@/lib/api-guard"
import { getTranslationStats } from "@/lib/i18n-manager"

/**
 * GET /api/admin/i18n/status
 * Returns translation stats for all locales
 */
export const GET = withEditorAuth(async () => {
  const stats = await getTranslationStats()
  
  // Serialize dates
  const serialized = stats.map(s => ({
    ...s,
    updatedAt: s.updatedAt?.toISOString() || null,
  }))
  
  return NextResponse.json({ stats: serialized })
})
