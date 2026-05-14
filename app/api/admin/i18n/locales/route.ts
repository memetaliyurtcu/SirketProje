import { NextResponse } from "next/server"
import { withAdminAuth, logAdminAction } from "@/lib/api-guard"
import { 
  getI18nConfig,
  addLocale,
  removeLocale,
  updateLocaleConfig
} from "@/lib/i18n-manager"

/**
 * GET /api/admin/i18n/locales
 * Get all configured locales
 */
export async function GET() {
  const config = await getI18nConfig()
  return NextResponse.json({ 
    locales: config.locales,
    sourceLocale: config.sourceLocale,
    namespaces: config.namespaces
  })
}

/**
 * POST /api/admin/i18n/locales
 * Add a new locale (admin only)
 * 
 * Body: { code: string, name: string, flag: string }
 */
export const POST = withAdminAuth(async (request, { user }) => {
  const body = await request.json()
  const { code, name, flag } = body
  
  if (!code || !name || !flag) {
    return NextResponse.json({ 
      error: "Missing required fields: code, name, flag" 
    }, { status: 400 })
  }
  
  try {
    await addLocale({ code, name, flag, enabled: true }, user)
    return NextResponse.json({ success: true, code })
  } catch (error) {
    return NextResponse.json({ 
      error: (error as Error).message 
    }, { status: 400 })
  }
})

/**
 * PATCH /api/admin/i18n/locales
 * Update a locale's config (admin only)
 * 
 * Body: { code: string, name?: string, flag?: string, enabled?: boolean }
 */
export const PATCH = withAdminAuth(async (request, { user }) => {
  const body = await request.json()
  const { code, ...updates } = body
  
  if (!code) {
    return NextResponse.json({ error: "Locale code required" }, { status: 400 })
  }
  
  try {
    await updateLocaleConfig(code, updates, user)
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ 
      error: (error as Error).message 
    }, { status: 400 })
  }
})

/**
 * DELETE /api/admin/i18n/locales
 * Remove a locale (admin only)
 * 
 * Body: { code: string }
 */
export const DELETE = withAdminAuth(async (request, { user }) => {
  const body = await request.json()
  const { code } = body
  
  if (!code) {
    return NextResponse.json({ error: "Locale code required" }, { status: 400 })
  }
  
  try {
    await removeLocale(code, user)
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ 
      error: (error as Error).message 
    }, { status: 400 })
  }
})
