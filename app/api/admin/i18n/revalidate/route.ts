import { NextResponse } from "next/server"
import { withAdminAuth, logAdminAction } from "@/lib/api-guard"
import { revalidateTag } from "next/cache"

export const POST = withAdminAuth(async (request, { user }) => {
  try {
    revalidateTag("i18n-cache", {})
    
    await logAdminAction(user, "update", "system", "cache-revalidate", {
      tag: "i18n-cache"
    })
    
    return NextResponse.json({ 
      success: true, 
      message: "Translation cache cleared successfully" 
    })
  } catch (error) {
    console.error("Cache revalidation failed:", error)
    return NextResponse.json({ 
      error: "Failed to clear cache" 
    }, { status: 500 })
  }
})
