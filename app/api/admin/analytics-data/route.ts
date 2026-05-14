import { NextRequest, NextResponse } from "next/server"
import { withEditorAuth } from "@/lib/api-guard"
import { adminDb } from "@/lib/admin"

// GET /api/admin/analytics-data - Get comprehensive analytics data
export const GET = withEditorAuth(async (request) => {
  const { searchParams } = new URL(request.url)
  const days = parseInt(searchParams.get("days") || "90", 10)

  try {
    // Fetch all required data in parallel
    const [dailySnapshot, auditSnapshot, systemSnapshot, trafficSnapshot] = await Promise.all([
      adminDb.collection("analyticsDaily")
        .orderBy("date", "desc")
        .limit(days)
        .get(),
      adminDb.collection("auditLogs")
        .orderBy("timestamp", "desc")
        .limit(50)
        .get(),
      adminDb.collection("systemLogs")
        .orderBy("timestamp", "desc")
        .limit(50)
        .get(),
      adminDb.collection("analyticsEvents")
        .orderBy("timestamp", "desc")
        .limit(2000)
        .get(),
    ])

    // Process daily stats
    const dailyStats = dailySnapshot.docs.map((doc) => {
      const data = doc.data()
      return {
        id: doc.id,
        date: doc.id,
        pageViewsTotal: data.pageViewsTotal || data.pageViews || 0,
        pageViewsByPath: data.pageViewsByPath || {},
        viewsByCountry: data.viewsByCountry || {},
        viewsByReferrer: data.viewsByReferrer || {},
        contentViewsById: data.contentViewsById || {},
        downloadsById: data.downloadsById || {},
        downloadsTotal: data.downloadsTotal || 0,
        downloadsByCategory: data.downloadsByCategory || {},
        downloadsByLanguage: data.downloadsByLanguage || {},
        contactSubmissionsTotal: data.contactSubmissionsTotal || 0,
        errorsTotal: data.errorsTotal || 0,
        blockedTotal: data.blockedTotal || 0,
      }
    })

    // Process audit logs
    const auditLogs = auditSnapshot.docs.map((doc) => {
      const data = doc.data()
      return {
        id: doc.id,
        ...data,
        timestamp: data.timestamp?.toDate?.() || new Date(data.timestamp),
      }
    })

    // Process system logs
    const systemLogs = systemSnapshot.docs.map((doc) => {
      const data = doc.data()
      return {
        id: doc.id,
        ...data,
        timestamp: data.timestamp?.toDate?.() || new Date(data.timestamp),
      }
    })

    // Process traffic/analytics events
    const trafficLogs = trafficSnapshot.docs.map((doc) => {
      const data = doc.data()
      return {
        id: doc.id,
        ...data,
        timestamp: data.timestamp?.toDate?.() || new Date(data.timestamp),
      }
    })

    return NextResponse.json({
      dailyStats,
      auditLogs,
      systemLogs,
      trafficLogs,
    })
  } catch (error) {
    console.error("Error fetching analytics data:", error)
    return NextResponse.json({
      dailyStats: [],
      auditLogs: [],
      systemLogs: [],
      trafficLogs: [],
    })
  }
})
