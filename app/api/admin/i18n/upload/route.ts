import { NextResponse } from "next/server"
import { withAdminAuth, logAdminAction } from "@/lib/api-guard"
import { 
  saveTranslationDoc,
  getTranslationDoc,
  getI18nConfig,
  flattenKeys,
  unflattenKeys
} from "@/lib/i18n-manager"

/**
 * Deep merge two objects
 */
function deepMerge(
  target: Record<string, unknown>, 
  source: Record<string, unknown>,
  shouldOverwrite: boolean = true
): Record<string, unknown> {
  const result = { ...target }
  
  for (const key of Object.keys(source)) {
    const sourceValue = source[key]
    const targetValue = result[key]
    
    if (
      sourceValue !== null && 
      typeof sourceValue === "object" && 
      !Array.isArray(sourceValue) &&
      targetValue !== null &&
      typeof targetValue === "object" &&
      !Array.isArray(targetValue)
    ) {
      result[key] = deepMerge(
        targetValue as Record<string, unknown>,
        sourceValue as Record<string, unknown>,
        shouldOverwrite
      )
    } else {
        // If overwrite is enabled OR the key doesn't exist in target, set it
        if (shouldOverwrite || targetValue === undefined) {
            result[key] = sourceValue
        }
    }
  }
  
  return result
}

/**
 * POST /api/admin/i18n/upload
 * Upload/import a translations JSON file (admin only)
 * 
 * Body: { locale: string, messages: Record<string, unknown>, merge?: boolean, overwrite?: boolean }
 * - merge: if true, deep merge with existing translations (only updates provided keys)
 *          if false (default), replace entire locale
 * - overwrite: if true (default), overwrite existing values during merge
 *              if false, only fill in missing values
 */
export const POST = withAdminAuth(async (request, { user }) => {
  const body = await request.json()
  const { locale, messages, merge = false, overwrite = true } = body
  
  // Get dynamic locale config
  const config = await getI18nConfig()
  const validLocales = config.locales.map(l => l.code)
  
  // Validate locale
  if (!locale || !validLocales.includes(locale)) {
    return NextResponse.json({ 
      error: `Invalid locale. Must be one of: ${validLocales.join(", ")}` 
    }, { status: 400 })
  }

  
  // Validate messages
  if (!messages || typeof messages !== "object" || Array.isArray(messages)) {
    return NextResponse.json({ 
      error: "Invalid messages format. Must be a JSON object." 
    }, { status: 400 })
  }
  
  // Check if it's actually a nested translation object
  const keys = Object.keys(messages)
  if (keys.length === 0) {
    return NextResponse.json({ 
      error: "Empty translation file" 
    }, { status: 400 })
  }
  
  // Count total keys for logging
  const countKeys = (obj: Record<string, unknown>): number => {
    let count = 0
    for (const value of Object.values(obj)) {
      if (value !== null && typeof value === "object" && !Array.isArray(value)) {
        count += countKeys(value as Record<string, unknown>)
      } else {
        count++
      }
    }
    return count
  }
  
  let finalMessages = messages
  let mergedCount = 0
  
  // If merge mode, get existing and deep merge
  if (merge) {
    const existingDoc = await getTranslationDoc(locale)
    
    if (existingDoc && existingDoc.messages) {
      // Deep merge: existing is base, uploaded values override
      finalMessages = deepMerge(
        existingDoc.messages as Record<string, unknown>,
        messages,
        overwrite
      )
      mergedCount = countKeys(existingDoc.messages as Record<string, unknown>)
    }
  }
  
  const keyCount = countKeys(messages)
  const totalKeyCount = countKeys(finalMessages)
  const namespaces = Object.keys(finalMessages)
  
  // Save to Firestore
  await saveTranslationDoc(
    locale,
    finalMessages,
    user,
    merge 
      ? `Merged ${keyCount} keys into ${locale} translations (total: ${totalKeyCount} keys, overwrite: ${overwrite})`
      : `Uploaded ${locale} translations (${keyCount} keys, ${namespaces.length} namespaces)`
  )
  
  await logAdminAction(user, merge ? "merge" : "upload", "i18nLocale", locale, {
    keyCount,
    totalKeyCount,
    merged: merge,
    overwrite: merge ? overwrite : true,
    namespaces: namespaces.join(", ")
  })
  
  return NextResponse.json({ 
    success: true,
    locale,
    keyCount,
    totalKeyCount,
    merged: merge,
    namespaces
  })
})
