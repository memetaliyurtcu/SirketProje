import { NextResponse } from "next/server"
import { withEditorAuth } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"

interface RecentItem {
  id: string
  type: "partner" | "activity" | "event" | "publication" | "download" | "message"
  title: string
  date: string
}

// GET /api/admin/recent - Get recent items for dashboard
export const GET = withEditorAuth(async () => {
  try {
    const recent: RecentItem[] = []

    // Fetch recent items from each collection
    const [partnersSnap, activitiesSnap, eventsSnap, messagesSnap] = await Promise.all([
      adminDb.collection("partners").orderBy("createdAt", "desc").limit(2).get(),
      adminDb.collection("projectActivities").orderBy("createdAt", "desc").limit(2).get(),
      adminDb.collection("events").orderBy("createdAt", "desc").limit(2).get(),
      adminDb.collection("contactMessages").orderBy("createdAt", "desc").limit(2).get(),
    ])

    partnersSnap.docs.forEach((doc) => {
      const data = doc.data()
      recent.push({
        id: doc.id,
        type: "partner",
        title: typeof data.name === "object" ? data.name.en || Object.values(data.name)[0] : data.name,
        date: data.createdAt?.toDate?.().toISOString() || new Date().toISOString(),
      })
    })

    activitiesSnap.docs.forEach((doc) => {
      const data = doc.data()
      recent.push({
        id: doc.id,
        type: "activity",
        title: typeof data.title === "object" ? data.title.en || Object.values(data.title)[0] : data.title,
        date: data.createdAt?.toDate?.().toISOString() || new Date().toISOString(),
      })
    })

    eventsSnap.docs.forEach((doc) => {
      const data = doc.data()
      recent.push({
        id: doc.id,
        type: "event",
        title: typeof data.title === "object" ? data.title.en || Object.values(data.title)[0] : data.title,
        date: data.createdAt?.toDate?.().toISOString() || new Date().toISOString(),
      })
    })

    messagesSnap.docs.forEach((doc) => {
      const data = doc.data()
      recent.push({
        id: doc.id,
        type: "message",
        title: `Message from ${data.name}`,
        date: data.createdAt?.toDate?.().toISOString() || new Date().toISOString(),
      })
    })

    // Sort by date descending and limit to 5
    recent.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

    return NextResponse.json({ items: recent.slice(0, 5) })
  } catch (error) {
    console.error("Error fetching recent items:", error)
    return NextResponse.json({ items: [] }, { status: 200 }) // Return empty array on error
  }
})
