"use client"

import { DailyAnalyticsStats, AnalyticsEvent } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Download, Eye, AlertTriangle } from "lucide-react"

interface KPICardsProps {
  data: DailyAnalyticsStats[]
  trafficLogs?: AnalyticsEvent[]
}

export function KPICards({ data, trafficLogs = [] }: KPICardsProps) {
  // First try aggregating from daily stats
  let totalPageViews = data.reduce((acc, curr) => acc + (curr.pageViewsTotal || 0), 0)
  let totalDownloads = data.reduce((acc, curr) => {
    // Use explicit total if available, otherwise sum the map (backward compatibility)
    const dailyDownloads = curr.downloadsTotal ?? Object.values(curr.downloadsById || {}).reduce((a, b) => a + b, 0)
    return acc + dailyDownloads
  }, 0)
  let totalErrors = data.reduce((acc, curr) => acc + (curr.errorsTotal || 0) + (curr.blockedTotal || 0), 0)
  let totalSubmissions = data.reduce((acc, curr) => acc + (curr.contactSubmissionsTotal || 0), 0)

  // If no daily stats, fallback to raw traffic logs
  const hasNoDailyStats = data.length === 0 || (totalPageViews === 0 && totalDownloads === 0)

  if (hasNoDailyStats && trafficLogs.length > 0) {
    totalPageViews = trafficLogs.filter(log => log.type === "page_view").length
    totalDownloads = trafficLogs.filter(log => log.type === "download_click").length
    totalErrors = trafficLogs.filter(log => log.result === "blocked").length
    totalSubmissions = trafficLogs.filter(log => log.type === "contact_submit").length
  }

  const dataSource = hasNoDailyStats && trafficLogs.length > 0 ? "Recent" : "30d"

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Views ({dataSource})</CardTitle>
          <Eye className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalPageViews.toLocaleString()}</div>
          <p className="text-xs text-muted-foreground">
            Across all pages
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Downloads ({dataSource})</CardTitle>
          <Download className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalDownloads.toLocaleString()}</div>
          <p className="text-xs text-muted-foreground">
             Successful downloads
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Messages</CardTitle>
          <Users className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalSubmissions}</div>
          <p className="text-xs text-muted-foreground">
            Contact form submissions
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Blocks/Errors</CardTitle>
          <AlertTriangle className="h-4 w-4 text-destructive" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalErrors}</div>
          <p className="text-xs text-muted-foreground">
             Security blocks or backend errors
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

