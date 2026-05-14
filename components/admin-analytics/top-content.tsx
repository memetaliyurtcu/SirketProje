"use client"

import { useEffect, useState } from "react"
import { DailyAnalyticsStats, AnalyticsEvent } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface TopContentProps {
  data: DailyAnalyticsStats[]
  trafficLogs?: AnalyticsEvent[]
}

export function TopContent({ data, trafficLogs = [] }: TopContentProps) {
  const [downloadTitles, setDownloadTitles] = useState<Record<string, string>>({})

  // Aggregate data from daily stats
  const pageViews: Record<string, number> = {}
  const downloads: Record<string, number> = {}

  // First try daily stats
  data.forEach((day) => {
    if (day.pageViewsByPath) {
      Object.entries(day.pageViewsByPath).forEach(([path, count]) => {
        const cleanPath = path.replace(/_DOT_/g, ".")
        pageViews[cleanPath] = (pageViews[cleanPath] || 0) + count
      })
    }

    if (day.downloadsById) {
      Object.entries(day.downloadsById).forEach(([id, count]) => {
        downloads[id] = (downloads[id] || 0) + count
      })
    }
  })

  // If no daily stats, fallback to raw traffic logs
  if (Object.keys(pageViews).length === 0 && trafficLogs.length > 0) {
    trafficLogs.forEach((log) => {
      if (log.type === "page_view" && log.path) {
        pageViews[log.path] = (pageViews[log.path] || 0) + 1
      }
    })
  }

  if (Object.keys(downloads).length === 0 && trafficLogs.length > 0) {
    trafficLogs.forEach((log) => {
      if (log.type === "download_click" && log.downloadId) {
        downloads[log.downloadId] = (downloads[log.downloadId] || 0) + 1
      }
    })
  }

  const topPages = Object.entries(pageViews)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)

  const topDownloads = Object.entries(downloads)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)

  // Fetch download titles for the top downloads
  useEffect(() => {
    const fetchDownloadTitles = async () => {
      const ids = topDownloads.map(([id]) => id)
      if (ids.length === 0) return

      try {
        const response = await fetch("/api/admin/downloads/titles", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ ids }),
        })

        if (response.ok) {
          const titles = await response.json()
          setDownloadTitles(titles)
        }
      } catch (error) {
        console.error("Error fetching download titles:", error)
      }
    }

    fetchDownloadTitles()
  }, [JSON.stringify(topDownloads.map(([id]) => id))])

  const dataSource = data.length > 0 ? "30 Days" : "Recent Events"

  // Helper to format path nicely
  const formatPath = (path: string) => {
    if (path === "/" || path === "") return "Home"
    return path
      .replace(/^\//, "")
      .split("/")
      .map(segment => segment.charAt(0).toUpperCase() + segment.slice(1).replace(/-/g, " "))
      .join(" › ")
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Top Content ({dataSource})</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="pages">
          <TabsList>
            <TabsTrigger value="pages">Most Viewed Pages</TabsTrigger>
            <TabsTrigger value="downloads">Top Downloads</TabsTrigger>
          </TabsList>

          <TabsContent value="pages" className="mt-4">
            <div className="space-y-4">
              {topPages.length === 0 ? (
                <p className="text-sm text-muted-foreground">No page views recorded yet.</p>
              ) : (
                topPages.map(([path, count], i) => (
                  <div key={path} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-medium">
                        {i + 1}
                      </span>
                      <span className="text-sm font-medium truncate max-w-[200px]" title={path}>
                        {formatPath(path)}
                      </span>
                    </div>
                    <span className="text-sm text-muted-foreground">{count.toLocaleString()} views</span>
                  </div>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="downloads" className="mt-4">
             <div className="space-y-4">
              {topDownloads.length === 0 ? (
                <p className="text-sm text-muted-foreground">No downloads recorded yet.</p>
              ) : (
                topDownloads.map(([id, count], i) => (
                  <div key={id} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-medium">
                        {i + 1}
                      </span>
                      <span className="text-sm font-medium truncate max-w-[200px]" title={downloadTitles[id] || id}>
                        {downloadTitles[id] || id.substring(0, 15) + "..."}
                      </span>
                    </div>
                    <span className="text-sm text-muted-foreground">{count.toLocaleString()} downloads</span>
                  </div>
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}

