import { NextRequest, NextResponse } from "next/server"
import { adminDb } from "@/lib/admin"
import { withEditorAuth } from "@/lib/api-guard"

export const POST = withEditorAuth(async (req: NextRequest) => {
  try {
    const { ids } = await req.json()

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({})
    }

    // Firestore 'in' query supports max 10/30 items, but simple get is easier for small batches
    // Or we can just use getAll if we had the refs, but here we have IDs.
    // Let's simpler: fetch in batches of 10.
    
    // Actually, adminDb.getAll(...refs) is very efficient.
    const refs = ids.map(id => adminDb.collection("downloads").doc(id))
    
    // Retrieve all documents
    const snapshots = await adminDb.getAll(...refs)
    
    const titles: Record<string, string> = {}
    snapshots.forEach(doc => {
      if (doc.exists) {
        const data = doc.data()
        titles[doc.id] = data?.title || doc.id
      }
    })

    return NextResponse.json(titles)
  } catch (error) {
    console.error("Error fetching download titles:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
})
