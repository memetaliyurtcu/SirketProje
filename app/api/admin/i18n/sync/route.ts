import { NextResponse } from "next/server"
import { withAdminAuth } from "@/lib/api-guard"
import { 
  syncMissingKeys,
  getI18nConfig
} from "@/lib/i18n-manager"

/**
 * POST /api/admin/i18n/sync
 * Sync missing keys from source to target locale (admin only)
 * 
 * Body: { locale: string, usePlaceholder?: boolean, removeExtra?: boolean }
 */
export const POST = withAdminAuth(async (request, { user }) => {
  const body = await request.json()
  const { locale, usePlaceholder = false, removeExtra = false } = body
  
  // Get dynamic config
  const config = await getI18nConfig()
  const targetLocales = config.locales
    .filter(l => l.enabled && l.code !== config.sourceLocale)
    .map(l => l.code)
  
  // Validate locale
  if (!locale || !targetLocales.includes(locale)) {
    return NextResponse.json({ 
      error: `Invalid locale. Must be one of: ${targetLocales.join(", ")}` 
    }, { status: 400 })
  }
  
  // Perform sync
  const result = await syncMissingKeys(
    locale,
    user,
    { usePlaceholder, removeExtra }
  )
  
  return NextResponse.json({ 
    success: true,
    added: result.added,
    removed: result.removed
  })
})
