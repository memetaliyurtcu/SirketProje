import { NextResponse } from "next/server"
import { withEditorAuth } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"

// GET /api/admin/stats - Get admin dashboard stats
export const GET = withEditorAuth(async () => {
  try {
    const [partnersSnap, activitiesSnap, eventsSnap, pubsSnap, downloadsSnap, messagesSnap] = await Promise.all([
      adminDb.collection("partners").count().get(),
      adminDb.collection("projectActivities").count().get(),
      adminDb.collection("events").count().get(),
      adminDb.collection("publications").count().get(),
      adminDb.collection("downloads").count().get(),
      adminDb.collection("contactMessages").count().get(),
    ])

    const unreadSnap = await adminDb
      .collection("contactMessages")
      .where("isRead", "==", false)
      .count()
      .get()

    return NextResponse.json({
      partners: partnersSnap.data().count,
      projectActivities: activitiesSnap.data().count,
      events: eventsSnap.data().count,
      publications: pubsSnap.data().count,
      downloads: downloadsSnap.data().count,
      messages: messagesSnap.data().count,
      unreadMessages: unreadSnap.data().count,
    })
  } catch (error) {
    console.error("Error fetching admin stats:", error)
    return NextResponse.json(
      { error: "Failed to fetch stats" },
      { status: 500 }
    )
  }
})
