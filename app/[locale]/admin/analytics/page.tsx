"use client"

import { useState, useEffect } from "react"
import { adminApi } from "@/lib/api-client"
import { DailyAnalyticsStats, AuditLog, SystemLog, AnalyticsEvent } from "@/lib/types"
import { KPICards } from "@/components/admin-analytics/kpi-cards"
import { AnalyticsCharts } from "@/components/admin-analytics/charts-view"
import { LogsView } from "@/components/admin-analytics/logs-view"
import { TopContent } from "@/components/admin-analytics/top-content"
import { AudienceMetrics } from "@/components/admin-analytics/audience-metrics"
import { ContentViewTracker } from "@/components/content-view-tracker"
import { Loader2 } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { subDays } from "date-fns"

export default function AnalyticsPage() {
    const [loading, setLoading] = useState(true)
    const [timeRange, setTimeRange] = useState("30d")
    const [dailyStats, setDailyStats] = useState<DailyAnalyticsStats[]>([])
    const [auditLogs, setAuditLogs] = useState<AuditLog[]>([])
    const [systemLogs, setSystemLogs] = useState<SystemLog[]>([])
    const [trafficLogs, setTrafficLogs] = useState<AnalyticsEvent[]>([])
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true)
                // Fetch comprehensive analytics data via API
                const analyticsData = await adminApi.analytics.getSummary(90)

                // Map API response to expected types
                const stats = analyticsData.dailyStats.map(d => ({
                    id: d.id,
                    date: d.date,
                    pageViewsTotal: d.pageViewsTotal,
                    pageViewsByPath: d.pageViewsByPath,
                    viewsByCountry: d.viewsByCountry,
                    viewsByReferrer: d.viewsByReferrer,
                    contentViewsById: d.contentViewsById,
                    downloadsById: d.downloadsById,
                    downloadsTotal: d.downloadsTotal,
                    downloadsByCategory: d.downloadsByCategory,
                    downloadsByLanguage: d.downloadsByLanguage,
                    contactSubmissionsTotal: d.contactSubmissionsTotal,
                    errorsTotal: d.errorsTotal,
                    blockedTotal: d.blockedTotal,
                } as DailyAnalyticsStats))

                setDailyStats(stats)

                // Convert audit logs with proper date handling
                setAuditLogs(analyticsData.auditLogs.map(log => ({
                    ...log,
                    timestamp: typeof log.timestamp === 'string' ? new Date(log.timestamp) : log.timestamp,
                } as AuditLog)))

                // Convert system logs with proper date handling
                setSystemLogs(analyticsData.systemLogs.map(log => ({
                    ...log,
                    timestamp: typeof log.timestamp === 'string' ? new Date(log.timestamp) : log.timestamp,
                } as SystemLog)))

                // Convert traffic logs with proper date handling
                setTrafficLogs(analyticsData.trafficLogs.map(log => ({
                    ...log,
                    timestamp: typeof log.timestamp === 'string' ? new Date(log.timestamp) : log.timestamp,
                } as AnalyticsEvent)))
            } catch (err: any) {
                console.error("Failed to fetch analytics:", err)
                if (err.status === 401) {
                    setError("Permission denied. You strictly need Admin role.")
                } else {
                    setError("Failed to load data.")
                }
            } finally {
                setLoading(false)
            }
        }

        fetchData()
    }, [])

    // -- Filter Data based on Global Time Range --
    const getFilteredData = () => {
        // Deep copy to avoid mutating state
        const stats = [...dailyStats].sort((a, b) => a.date.localeCompare(b.date))

        if (timeRange === "1h" || timeRange === "24h") {
            // For short ranges, we don't use daily stats at all (or just today's if purely needed)
            // But KPI cards and AudienceMetrics need *some* data source.
            // AnalyticsCharts handles "1h"/"24h" using raw logs internally.
            // For KPI/Audience, we return empty stats so they rely on their fallback logic (raw logs)
            return []
        }

        // For "7d", "30d", "90d"
        const days = timeRange === "7d" ? 7 : timeRange === "90d" ? 90 : 30
        return stats.slice(-days)
    }

    const filteredStats = getFilteredData()

    if (loading) {
        return <div className="flex h-96 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
    }

    if (error) {
        return <div className="p-4 text-destructive border border-destructive/20 rounded-md bg-destructive/10">{error}</div>
    }

    return (
        <div className="space-y-6">
            <ContentViewTracker contentId="analytics-dashboard" contentType="admin" />
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Analytics</h1>
                    <p className="text-muted-foreground">System performance and audience insights.</p>
                </div>
                <Select value={timeRange} onValueChange={setTimeRange}>
                    <SelectTrigger className="w-[160px]">
                        <SelectValue placeholder="Select Range" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="1h">Last Hour (Live)</SelectItem>
                        <SelectItem value="24h">Last 24 Hours</SelectItem>
                        <SelectItem value="7d">Last 7 Days</SelectItem>
                        <SelectItem value="30d">Last 30 Days</SelectItem>
                        <SelectItem value="90d">Last 3 Months</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {/* KPI Cards: Dynamic Source */}
            <KPICards data={filteredStats} trafficLogs={trafficLogs} />

            {/* Main Charts: Handles its own granularity logic via timeRange */}
            <AnalyticsCharts dailyStats={dailyStats} trafficLogs={trafficLogs} timeRange={timeRange} />

            {/* Audience Metrics: Split Grid */}
            <AudienceMetrics data={filteredStats} trafficLogs={trafficLogs} />

            <div className="grid lg:grid-cols-3 gap-6">
                <div className="lg:col-span-3">
                    <TopContent data={filteredStats} trafficLogs={trafficLogs} />
                </div>
            </div>

            <LogsView auditLogs={auditLogs} systemLogs={systemLogs} trafficLogs={trafficLogs} />
        </div>
    )
}
