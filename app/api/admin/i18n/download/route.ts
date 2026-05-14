import { NextRequest, NextResponse } from "next/server"
import { withAdminAuth } from "@/lib/api-guard"
import { 
  getTranslationDoc,
  getI18nConfig,
  flattenKeys,
  unflattenKeys
} from "@/lib/i18n-manager"

/**
 * GET /api/admin/i18n/download
 * Download translations as JSON for browser download
 * 
 * Query params:
 * - locale: target locale code
 * - missingOnly: "true" to get only missing/empty keys
 */
export const GET = withAdminAuth(async (request: NextRequest) => {
  const { searchParams } = new URL(request.url)
  const locale = searchParams.get("locale")
  const missingOnly = searchParams.get("missingOnly") === "true"
  
  // Validate locale
  const config = await getI18nConfig()
  const validLocales = config.locales.map(l => l.code)
  
  if (!locale || !validLocales.includes(locale)) {
    return NextResponse.json({ 
      error: `Invalid locale. Must be one of: ${validLocales.join(", ")}` 
    }, { status: 400 })
  }
  
  // Get translation doc
  const doc = await getTranslationDoc(locale)
  
  if (!doc) {
    return NextResponse.json({ 
      error: `No translations found for locale: ${locale}` 
    }, { status: 404 })
  }
  
  let messages = doc.messages
  
  // If missingOnly, filter to only empty/missing keys
  if (missingOnly) {
    // Get English as source of truth
    const enDoc = await getTranslationDoc(config.sourceLocale)
    
    if (!enDoc) {
      return NextResponse.json({ 
        error: "Source locale (en) not found" 
      }, { status: 500 })
    }
    
    const enFlat = flattenKeys(enDoc.messages)
    const targetFlat = flattenKeys(doc.messages)
    const missingFlat: Record<string, string> = {}
    
    // Find empty or missing keys
    for (const [key, enValue] of Object.entries(enFlat)) {
      const targetValue = targetFlat[key]
      
      // Include if missing or empty
      if (targetValue === undefined || targetValue === "" || targetValue === null) {
        // Use English value as placeholder for context
        missingFlat[key] = typeof enValue === "string" ? `[TODO] ${enValue}` : ""
      }
    }
    
    messages = unflattenKeys(missingFlat)
  }
  
  // Create JSON content
  const jsonContent = JSON.stringify(messages, null, 2)
  
  // Determine filename
  const filename = missingOnly 
    ? `${locale}_missing.json` 
    : `${locale}.json`
  
  // Return as downloadable file
  return new NextResponse(jsonContent, {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  })
})
