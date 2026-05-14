"use client"

import { useState } from "react"
import { DailyAnalyticsStats, AnalyticsEvent } from "@/lib/types"
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Legend, PieChart, Pie, Cell
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { format, subHours, subMinutes, isAfter, startOfHour, startOfMinute } from "date-fns"

// Use CSS variables for chart colors to support themes (Dark/Light)
const CHART_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)'
]

export function AnalyticsCharts({
  dailyStats,
  trafficLogs,
  timeRange
}: {
  dailyStats: DailyAnalyticsStats[],
  trafficLogs: AnalyticsEvent[],
  timeRange: string
}) {
  const [activeTab, setActiveTab] = useState("traffic")

  // -- Data Processing Logic --

  // 1. Determine which dataset to use (Daily Aggregates vs Raw Logs)
  const useRawLogs = timeRange === "1h" || timeRange === "24h"

  let chartData: any[] = []

  if (useRawLogs) {
    // Aggregation logic for high-resolution views
    const now = new Date()
    const cutoff = timeRange === "1h" ? subMinutes(now, 60) : subHours(now, 24)

    // Filter logs within range
    const recentLogs = trafficLogs.filter(l => {
      const t = l.timestamp instanceof Date ? l.timestamp : (l.timestamp as any).toDate()
      return isAfter(t, cutoff)
    })

    // Bucket them
    const buckets: Record<string, { time: Date, views: number, downloads: number, dateLabel: string }> = {}

    // Initialize buckets to ensure continuity (fill zeros)? 
    // For simplicity, we'll map existing data first. 
    // Ideally we should fill gaps, but let's start with sparse.

    recentLogs.forEach(log => {
      const t = log.timestamp instanceof Date ? log.timestamp : (log.timestamp as any).toDate()
      // Bucket Key
      let key = ""
      let label = ""

      if (timeRange === "1h") {
        // Minute resolution
        key = startOfMinute(t).toISOString()
        label = format(t, "HH:mm")
      } else {
        // Hour resolution
        key = startOfHour(t).toISOString()
        label = format(t, "HH:mm")
      }

      if (!buckets[key]) {
        buckets[key] = { time: t, views: 0, downloads: 0, dateLabel: label }
      }

      if (log.type === "page_view") buckets[key].views++
      if (log.type === "download_click") buckets[key].downloads++
    })

    chartData = Object.values(buckets).sort((a, b) => a.time.getTime() - b.time.getTime())

  } else {
    // Use Daily Stats (Existing Logic)
    const sortedData = [...dailyStats].sort((a, b) => a.date.localeCompare(b.date))

    const filteredData = sortedData.slice(
      timeRange === "7d" ? -7 :
        timeRange === "30d" ? -30 :
          -90
    )

    chartData = filteredData.map(d => ({
      dateLabel: d.date.substring(5), // MM-DD
      views: d.pageViewsTotal || 0,
      downloads: Object.values(d.downloadsById || {}).reduce((sum, n) => sum + n, 0),
      submissions: d.contactSubmissionsTotal || 0,
      errors: d.errorsTotal || 0
    }))
  }

  // Aggregate for Pie Charts (Downloads by Category)
  // First try daily stats, fallback to raw logs
  const categoryStats: Record<string, number> = {}

  dailyStats.slice(-30).forEach(d => {
    if (d.downloadsByCategory) {
      Object.entries(d.downloadsByCategory).forEach(([cat, count]) => {
        categoryStats[cat] = (categoryStats[cat] || 0) + count
      })
    }
  })

  // If no category data from daily stats, try raw traffic logs
  if (Object.keys(categoryStats).length === 0 && trafficLogs.length > 0) {
    trafficLogs.forEach(log => {
      if (log.type === "download_click" && log.category) {
        categoryStats[log.category] = (categoryStats[log.category] || 0) + 1
      }
    })
  }

  const pieData = Object.entries(categoryStats)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)

  // Custom Tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-popover border border-border rounded-lg shadow-lg p-3 text-sm backdrop-blur-sm">
          <p className="font-medium mb-2 text-popover-foreground">{label}</p>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center gap-2 mb-1 last:mb-0">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
              <span className="text-muted-foreground capitalize">{entry.name}:</span>
              <span className="font-bold text-foreground">{entry.value}</span>
            </div>
          ))}
        </div>
      )
    }
    return null
  }

  return (
    <div className="grid gap-6 md:grid-cols-3">
      {/* Main Trend Chart - Spans 2 cols */}
      <Card className="md:col-span-2">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Performance Trends</CardTitle>
              <CardDescription>
                {timeRange === "1h" ? "Traffic in last 60 minutes" :
                  timeRange === "24h" ? "Traffic in last 24 hours" :
                    "Daily aggregated traffic"}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-[200px]">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="traffic">Traffic</TabsTrigger>
                  <TabsTrigger value="engagement">Actions</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="h-[350px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              {activeTab === "traffic" ? (
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--chart-1)" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="var(--chart-1)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis
                    dataKey="dateLabel"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                    dy={10}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="views"
                    stroke="var(--chart-1)"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorViews)"
                    name="Page Views"
                    animationDuration={1500}
                  />
                </AreaChart>
              ) : (
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis
                    dataKey="dateLabel"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend />
                  <Bar
                    dataKey="downloads"
                    fill="var(--chart-2)"
                    name="Downloads"
                    radius={[4, 4, 0, 0]}
                    animationDuration={1500}
                  />
                  <Bar
                    dataKey="submissions"
                    fill="var(--chart-3)"
                    name="Messages"
                    radius={[4, 4, 0, 0]}
                    animationDuration={1500}
                  />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Distribution Chart - Spans 1 col */}
      <Card className="flex flex-col">
        <CardHeader>
          <CardTitle>Download Categories</CardTitle>
          <CardDescription>Preference distribution</CardDescription>
        </CardHeader>
        <CardContent className="flex-1 flex items-center justify-center min-h-[300px]">
          {pieData.length > 0 ? (
            <div className="w-full h-[300px] relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
              {/* Center Text */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-center">
                  <span className="text-2xl font-bold block">{pieData.reduce((a, b) => a + b.value, 0)}</span>
                  <span className="text-xs text-muted-foreground uppercase">Total</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center text-muted-foreground text-sm">
              No download data available
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
