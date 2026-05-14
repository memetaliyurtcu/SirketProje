import { NextResponse } from "next/server"
import { withEditorAuth } from "@/lib/api-guard"
import { 
  getTranslationDoc,
  compareLocales,
  getI18nConfig
} from "@/lib/i18n-manager"

/**
 * GET /api/admin/i18n/[targetLocale]
 * Get comparison data for a locale (editor+)
 */
export const GET = withEditorAuth(async (request, { params }) => {
  const { targetLocale } = await params
  
  // Get dynamic config
  const config = await getI18nConfig()
  const targetLocales = config.locales
    .filter(l => l.enabled)
    .map(l => l.code)
  
  // Validate locale
  if (!targetLocales.includes(targetLocale)) {
    return NextResponse.json({ 
      error: `Invalid locale. Must be one of: ${targetLocales.join(", ")}` 
    }, { status: 400 })
  }
  
  // Get source (EN)
  const enDoc = await getTranslationDoc(config.sourceLocale)
  if (!enDoc) {
    return NextResponse.json({ 
      error: "Source translations not found. Run import first.",
      keys: []
    }, { status: 200 })
  }
  
  // Get target
  const targetDoc = await getTranslationDoc(targetLocale)
  
  // Compare
  const comparison = compareLocales(
    enDoc.messages,
    targetDoc?.messages || {}
  )
  
  return NextResponse.json({ 
    keys: comparison.keys,
    stats: comparison.stats,
    approved: targetDoc?.approved || false,
    updatedAt: targetDoc?.updatedAt?.toISOString() || null,
    updatedBy: targetDoc?.updatedBy?.email || null
  })
})
