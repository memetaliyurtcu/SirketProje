import { NextResponse } from "next/server"
import { adminDb, isAdminInitialized } from "@/lib/admin"
import { unstable_cache } from "next/cache"

const getMaintenanceStatus = unstable_cache(
  async () => {
    if (!isAdminInitialized()) return false
    try {
      const doc = await adminDb.collection("siteSettings").doc("general").get()
      if (doc.exists) {
        const data = doc.data()
        return data?.features?.maintenanceMode || false
      }
      return false
    } catch (error) {
      console.error("Error fetching maintenance status:", error)
      return false
    }
  },
  ["maintenance-status"],
  { revalidate: 60 } // Cache for 60 seconds
)

export async function GET() {
  try {
    const maintenanceMode = await getMaintenanceStatus()
    return NextResponse.json({ maintenanceMode })
  } catch (error) {
    console.error("Error checking maintenance status:", error)
    return NextResponse.json({ maintenanceMode: false })
  }
}
