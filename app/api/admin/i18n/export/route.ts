import { NextResponse } from "next/server"
import { withAdminAuth, logAdminAction } from "@/lib/api-guard"
import { 
  getAllTranslationDocs,
  getEnabledLocales 
} from "@/lib/i18n-manager"
import * as fs from "fs/promises"
import * as path from "path"

/**
 * POST /api/admin/i18n/export
 * Export Firestore translations to messages/*.json files (admin only)
 */
export const POST = withAdminAuth(async (request, { user }) => {
  const docs = await getAllTranslationDocs()
  const locales = await getEnabledLocales()
  
  const exported: string[] = []
  const errors: string[] = []
  
  for (const locale of locales) {
    const doc = docs.get(locale.code)
    if (!doc) {
      errors.push(`${locale.code}: No data in Firestore`)
      continue
    }
    
    try {
      const filePath = path.join(process.cwd(), "messages", `${locale.code}.json`)
      const content = JSON.stringify(doc.messages, null, 2) + "\n"
      await fs.writeFile(filePath, content, "utf-8")
      exported.push(locale.code)
    } catch (err) {
      errors.push(`${locale.code}: ${(err as Error).message}`)
    }
  }
  
  await logAdminAction(user, "export", "i18nLocale", "all", { exported, errors })
  
  return NextResponse.json({ 
    success: errors.length === 0,
    exported,
    errors 
  })
})
