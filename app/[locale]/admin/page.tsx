"use client"

import { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Calendar, CalendarDays, BookOpen, Download, MessageSquare, Users, Loader2, ArrowRight } from "lucide-react"
import { format } from "date-fns"
import { ContentViewTracker } from "@/components/content-view-tracker"
import { requireModule } from "@/modules/guard"

interface DashboardStats {
  partners: number
  projectActivities: number
  events: number
  publications: number
  downloads: number
  messages: number
  unreadMessages: number
}

interface RecentItem {
  id: string
  type: "partner" | "activity" | "event" | "publication" | "download" | "message"
  title: string
  date: Date
}

export default function AdminDashboardPage() {
  requireModule("admin-dashboard")
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [recentItems, setRecentItems] = useState<RecentItem[]>([])
  const [loading, setLoading] = useState(true)

  const fetchStats = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/stats")
      if (!response.ok) {
        throw new Error("Failed to fetch stats")
      }
      const data = await response.json()
      setStats(data)
    } catch (error) {
      console.error("Error fetching stats:", error)
      setStats({
        partners: 0,
        projectActivities: 0,
        events: 0,
        publications: 0,
        downloads: 0,
        messages: 0,
        unreadMessages: 0,
      })
    }
  }, [])

  const fetchRecentItems = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/recent")
      if (!response.ok) {
        throw new Error("Failed to fetch recent items")
      }
      const data = await response.json()
      // Convert date strings to Date objects
      const items = (data.items || []).map((item: { id: string; type: string; title: string; date: string }) => ({
        ...item,
        date: new Date(item.date),
      }))
      setRecentItems(items)
    } catch (error) {
      console.error("Error fetching recent items:", error)
      setRecentItems([])
    }
  }, [])

  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      await Promise.all([fetchStats(), fetchRecentItems()])
      setLoading(false)
    }
    loadData()
  }, [fetchStats, fetchRecentItems])

  const getTypeIcon = (type: RecentItem["type"]) => {
    switch (type) {
      case "partner":
        return <Users className="w-4 h-4" />
      case "activity":
        return <Calendar className="w-4 h-4" />
      case "event":
        return <CalendarDays className="w-4 h-4" />
      case "publication":
        return <BookOpen className="w-4 h-4" />
      case "download":
        return <Download className="w-4 h-4" />
      case "message":
        return <MessageSquare className="w-4 h-4" />
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-100">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <ContentViewTracker contentId="admin-dashboard" contentType="admin_page" />
      <div>
        <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground">Welcome back! Here&apos;s an overview of your site content.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border-border/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Partners</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{stats?.partners || 0}</div>
            <Link href="/admin/partners" className="text-xs text-primary hover:underline flex items-center gap-1 mt-1">
              Manage partners <ArrowRight className="w-3 h-3" />
            </Link>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Project Activities</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{stats?.projectActivities || 0}</div>
            <Link href="/admin/project-activity" className="text-xs text-primary hover:underline flex items-center gap-1 mt-1">
              Manage activities <ArrowRight className="w-3 h-3" />
            </Link>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Events</CardTitle>
            <CalendarDays className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{stats?.events || 0}</div>
            <Link href="/admin/events" className="text-xs text-primary hover:underline flex items-center gap-1 mt-1">
              Manage events <ArrowRight className="w-3 h-3" />
            </Link>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Publications</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{stats?.publications || 0}</div>
            <Link href="/admin/publications" className="text-xs text-primary hover:underline flex items-center gap-1 mt-1">
              Manage publications <ArrowRight className="w-3 h-3" />
            </Link>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Messages</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{stats?.messages || 0}</div>
            {stats?.unreadMessages && stats.unreadMessages > 0 ? (
              <span className="text-xs text-orange-600">{stats.unreadMessages} unread</span>
            ) : (
              <span className="text-xs text-muted-foreground">All read</span>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border/50">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {recentItems.length > 0 ? (
              <div className="space-y-4">
                {recentItems.map((item) => (
                  <div key={`${item.type}-${item.id}`} className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                      {getTypeIcon(item.type)}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-foreground">{item.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(item.date, "MMM d, yyyy 'at' h:mm a")}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">
                No recent activity. Start by adding content to your site.
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <Link href="/admin/partners/new" className="p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                <div className="flex items-center gap-2 mb-2">
                  <Users className="w-4 h-4 text-primary" />
                  <span className="text-sm font-medium">Add Partner</span>
                </div>
                <p className="text-xs text-muted-foreground">Add a new consortium partner</p>
              </Link>

              <Link href="/admin/project-activity/new" className="p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="w-4 h-4 text-primary" />
                  <span className="text-sm font-medium">Add Activity</span>
                </div>
                <p className="text-xs text-muted-foreground">Create project activity</p>
              </Link>

              <Link href="/admin/events/new" className="p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                <div className="flex items-center gap-2 mb-2">
                  <CalendarDays className="w-4 h-4 text-primary" />
                  <span className="text-sm font-medium">Add Event</span>
                </div>
                <p className="text-xs text-muted-foreground">Create upcoming event</p>
              </Link>

              <Link href="/admin/publications/new" className="p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                <div className="flex items-center gap-2 mb-2">
                  <BookOpen className="w-4 h-4 text-primary" />
                  <span className="text-sm font-medium">Add Publication</span>
                </div>
                <p className="text-xs text-muted-foreground">Manage research papers</p>
              </Link>

              <Link href="/admin/downloads/new" className="p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                <div className="flex items-center gap-2 mb-2">
                  <Download className="w-4 h-4 text-primary" />
                  <span className="text-sm font-medium">Add Download</span>
                </div>
                <p className="text-xs text-muted-foreground">Manage downloadable files</p>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
