import { NextResponse } from "next/server"
import { withAdminAuth } from "@/lib/api-guard"
import { 
  saveTranslationDoc, 
  getTranslationDoc,
  compareLocales,
  getI18nConfig
} from "@/lib/i18n-manager"

/**
 * POST /api/admin/i18n/save
 * Save translations for a locale (admin only)
 * Admins can edit any locale, including the source language
 * 
 * Body: { locale: string, messages: Record<string, unknown>, commitMessage?: string }
 */
export const POST = withAdminAuth(async (request, { user }) => {
  const body = await request.json()
  const { locale, messages, commitMessage } = body
  
  // Get dynamic config
  const config = await getI18nConfig()
  const validLocales = config.locales.map(l => l.code)
  
  // Validate locale
  if (!locale || !validLocales.includes(locale)) {
    return NextResponse.json({ error: "Invalid locale" }, { status: 400 })
  }
  
  // Validate messages structure
  if (!messages || typeof messages !== "object") {
    return NextResponse.json({ error: "Invalid messages format" }, { status: 400 })
  }
  
  // Get source for validation
  const enDoc = await getTranslationDoc(config.sourceLocale)
  if (!enDoc) {
    return NextResponse.json({ 
      error: "Source translations not found. Run import first." 
    }, { status: 400 })
  }
  
  // Check for type mismatches (would break the app)
  const comparison = compareLocales(enDoc.messages, messages)
  if (comparison.stats.typeMismatch > 0) {
    const mismatches = comparison.keys
      .filter(k => k.status === "type_mismatch")
      .map(k => k.key)
    return NextResponse.json({ 
      error: "Type mismatches detected",
      keys: mismatches 
    }, { status: 400 })
  }
  
  // Save
  await saveTranslationDoc(
    locale, 
    messages, 
    user,
    commitMessage
  )
  
  return NextResponse.json({ success: true })
})
