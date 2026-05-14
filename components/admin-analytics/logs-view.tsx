"use client"

import { useState } from "react"
import { AuditLog, SystemLog, AnalyticsEvent } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Search, Download, ChevronLeft, ChevronRight } from "lucide-react"
import { format } from "date-fns"

const ITEMS_PER_PAGE = 15

interface LogsViewProps {
  auditLogs: AuditLog[]
  systemLogs: SystemLog[]
  trafficLogs?: AnalyticsEvent[]
}

export function LogsView({ auditLogs, systemLogs, trafficLogs = [] }: LogsViewProps) {
  const [searchTerm, setSearchTerm] = useState("")
  // Pagination state for each tab
  const [trafficPage, setTrafficPage] = useState(1)
  const [auditPage, setAuditPage] = useState(1)
  const [systemPage, setSystemPage] = useState(1)

  // -- Filter Logic -- 
  const filteredTraffic = trafficLogs.filter(log => {
    if (!searchTerm) return true
    const term = searchTerm.toLowerCase()
    return (
      log.path?.toLowerCase().includes(term) ||
      log.contentId?.toLowerCase().includes(term) ||
      log.ipHash?.includes(term) ||
      log.country?.toLowerCase().includes(term) ||
      log.type.includes(term)
    )
  })

  const filteredAudit = auditLogs.filter(log => {
    if (!searchTerm) return true
    const term = searchTerm.toLowerCase()
    return (
      log.actorEmail.toLowerCase().includes(term) ||
      log.action.toLowerCase().includes(term) ||
      log.targetType.toLowerCase().includes(term) ||
      log.targetId.includes(term)
    )
  })

  const filteredSystem = systemLogs.filter(log => {
    if (!searchTerm) return true
    const term = searchTerm.toLowerCase()
    return (
      log.message.toLowerCase().includes(term) ||
      log.source.toLowerCase().includes(term) ||
      log.level.toLowerCase().includes(term)
    )
  })

  // Calculate pagination on Filtered Results
  const trafficTotal = filteredTraffic.length
  const trafficTotalPages = Math.ceil(trafficTotal / ITEMS_PER_PAGE)
  const trafficStart = (trafficPage - 1) * ITEMS_PER_PAGE
  const paginatedTraffic = filteredTraffic.slice(trafficStart, trafficStart + ITEMS_PER_PAGE)

  const auditTotal = filteredAudit.length
  const auditTotalPages = Math.ceil(auditTotal / ITEMS_PER_PAGE)
  const auditStart = (auditPage - 1) * ITEMS_PER_PAGE
  const paginatedAudit = filteredAudit.slice(auditStart, auditStart + ITEMS_PER_PAGE)

  const systemTotal = filteredSystem.length
  const systemTotalPages = Math.ceil(systemTotal / ITEMS_PER_PAGE)
  const systemStart = (systemPage - 1) * ITEMS_PER_PAGE
  const paginatedSystem = filteredSystem.slice(systemStart, systemStart + ITEMS_PER_PAGE)

  const handleExport = (type: "audit" | "system" | "traffic") => {
    const data = type === "audit" ? auditLogs : type === "system" ? systemLogs : trafficLogs
    if (!data.length) return

    const headers = type === "audit"
      ? ["Time", "Action", "Actor", "Role", "Target Type", "Target ID", "Details"]
      : type === "system"
        ? ["Time", "Level", "Source", "Message", "Context"]
        : ["Time", "Type", "Path", "Content ID", "Country", "IP Hash", "Result"]

    const csvContent = [
      headers.join(","),
      ...data.map((row: any) => {
        const time = row.timestamp instanceof Date ? row.timestamp.toISOString() : new Date(row.timestamp?.seconds * 1000 || Date.now()).toISOString()

        if (type === "audit") {
          return [
            time,
            `"${row.action}"`,
            `"${row.actorEmail}"`,
            `"${row.actorRole || ""}"`,
            `"${row.targetType}"`,
            `"${row.targetId}"`,
            `"${JSON.stringify(row.metadata || {}).replace(/"/g, '""')}"`
          ].join(",")
        } else if (type === "system") {
          return [
            time,
            `"${row.level}"`,
            `"${row.source}"`,
            `"${row.message}"`,
            `"${JSON.stringify(row.context || {}).replace(/"/g, '""')}"`
          ].join(",")
        } else {
          return [
            time,
            `"${row.type}"`,
            `"${row.path || ""}"`,
            `"${row.contentId || ""}"`,
            `"${row.country || ""}"`,
            `"${row.ipHash || ""}"`,
            `"${row.result || ""}"`
          ].join(",")
        }
      })
    ].join("\n")

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.setAttribute("download", `${type}-logs-${format(new Date(), "yyyy-MM-dd")}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // Helper to safely format timestamp
  const formatTimestamp = (timestamp: any, formatStr: string) => {
    try {
      if (timestamp instanceof Date) return format(timestamp, formatStr)
      if (timestamp?.toDate) return format(timestamp.toDate(), formatStr)
      if (timestamp?.seconds) return format(new Date(timestamp.seconds * 1000), formatStr)
      return format(new Date(timestamp), formatStr)
    } catch {
      return "-"
    }
  }

  // Pagination component
  const Pagination = ({
    current,
    total,
    totalItems,
    onPrev,
    onNext
  }: {
    current: number
    total: number
    totalItems: number
    onPrev: () => void
    onNext: () => void
  }) => (
    <div className="flex items-center justify-between mt-4 pt-4 border-t">
      <span className="text-sm text-muted-foreground">
        {totalItems} total items
      </span>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onPrev}
          disabled={current === 1}
        >
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <span className="text-sm px-2">
          Page {current} of {total || 1}
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={onNext}
          disabled={current >= total}
        >
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  )

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <CardTitle>System Logs & Traffic</CardTitle>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search logs..."
            className="pl-8"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value)
              setTrafficPage(1) // Reset pagination on search
              setAuditPage(1)
              setSystemPage(1)
            }}
          />
        </div>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="traffic">
          <div className="flex items-center justify-between mb-4">
            <TabsList>
              <TabsTrigger value="traffic">Traffic ({trafficTotal})</TabsTrigger>
              <TabsTrigger value="audit">Audit Logs ({auditTotal})</TabsTrigger>
              <TabsTrigger value="system">System Logs ({systemTotal})</TabsTrigger>
            </TabsList>
          </div>

          {/* Traffic Logs Tab */}
          <TabsContent value="traffic" className="mt-0">
            <div className="flex justify-end mb-2">
              <Button variant="outline" size="sm" onClick={() => handleExport("traffic")}>
                <Download className="w-4 h-4 mr-2" /> Export CSV
              </Button>
            </div>
            <div className="rounded-md border">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted text-muted-foreground">
                  <tr>
                    <th className="p-2">Time</th>
                    <th className="p-2">Type</th>
                    <th className="p-2">Path / Content</th>
                    <th className="p-2">Country</th>
                    <th className="p-2">Meta</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedTraffic.length === 0 ? (
                    <tr><td colSpan={5} className="p-4 text-center text-muted-foreground">No traffic found</td></tr>
                  ) : (
                      paginatedTraffic.map((log, idx) => (
                        <tr key={log.id || `traffic-${idx}`} className="border-t hover:bg-muted/50">
                        <td className="p-2 whitespace-nowrap text-muted-foreground">
                            {formatTimestamp(log.timestamp, "HH:mm:ss")}
                        </td>
                        <td className="p-2">
                          <span className={`px-2 py-0.5 rounded text-xs font-medium uppercase
                                   ${log.type === 'page_view' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                                log.type === 'download_click' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' :
                                  'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400'}`}>
                            {log.type.replace("_", " ")}
                          </span>
                        </td>
                        <td className="p-2 max-w-[200px] truncate" title={log.path || log.contentId}>
                          {log.path || log.contentId || "-"}
                        </td>
                        <td className="p-2">{log.country || "-"}</td>
                        <td className="p-2 text-xs text-muted-foreground">
                            {log.result ? `Result: ${log.result}` : (log.uaFamily || "unknown")}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {trafficTotalPages > 1 && (
              <Pagination
                current={trafficPage}
                total={trafficTotalPages}
                totalItems={trafficTotal}
                onPrev={() => setTrafficPage(p => Math.max(1, p - 1))}
                onNext={() => setTrafficPage(p => Math.min(trafficTotalPages, p + 1))}
              />
            )}
          </TabsContent>

          {/* Audit Logs Tab */}
          <TabsContent value="audit" className="mt-0">
            <div className="flex justify-end mb-2">
              <Button variant="outline" size="sm" onClick={() => handleExport("audit")}>
                <Download className="w-4 h-4 mr-2" /> Export CSV
              </Button>
            </div>
            <div className="rounded-md border">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted text-muted-foreground">
                  <tr>
                    <th className="p-2">Time</th>
                    <th className="p-2">Action</th>
                    <th className="p-2">Actor</th>
                    <th className="p-2">Target</th>
                    <th className="p-2">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedAudit.length === 0 ? (
                    <tr><td colSpan={5} className="p-4 text-center text-muted-foreground">No audit logs found</td></tr>
                  ) : (
                      paginatedAudit.map((log) => (
                      <tr key={log.id} className="border-t hover:bg-muted/50">
                        <td className="p-2 whitespace-nowrap text-muted-foreground">
                            {formatTimestamp(log.timestamp, "MM/dd HH:mm")}
                        </td>
                        <td className="p-2 font-medium">{log.action}</td>
                        <td className="p-2">
                          <div className="flex flex-col">
                              <span className="truncate max-w-[150px]">{log.actorEmail}</span>
                            <span className="text-xs text-muted-foreground uppercase">{log.actorRole || "user"}</span>
                          </div>
                        </td>
                          <td className="p-2">
                            <span className="text-xs bg-muted px-1.5 py-0.5 rounded">{log.targetType}</span>
                            <span className="ml-1 text-muted-foreground truncate max-w-[100px]" title={log.targetId}>
                              {log.targetId.substring(0, 8)}...
                            </span>
                          </td>
                          <td className="p-2 text-xs text-muted-foreground max-w-[150px] truncate">
                            {log.metadata ? JSON.stringify(log.metadata) : "-"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {auditTotalPages > 1 && (
              <Pagination
                current={auditPage}
                total={auditTotalPages}
                totalItems={auditTotal}
                onPrev={() => setAuditPage(p => Math.max(1, p - 1))}
                onNext={() => setAuditPage(p => Math.min(auditTotalPages, p + 1))}
              />
            )}
          </TabsContent>

          {/* System Logs Tab */}
          <TabsContent value="system" className="mt-0">
            <div className="flex justify-end mb-2">
              <Button variant="outline" size="sm" onClick={() => handleExport("system")}>
                <Download className="w-4 h-4 mr-2" /> Export CSV
              </Button>
            </div>
            <div className="rounded-md border">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted text-muted-foreground">
                  <tr>
                    <th className="p-2">Time</th>
                    <th className="p-2">Level</th>
                    <th className="p-2">Source</th>
                    <th className="p-2">Message</th>
                    <th className="p-2">Context</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedSystem.length === 0 ? (
                    <tr><td colSpan={5} className="p-4 text-center text-muted-foreground">No system logs found</td></tr>
                  ) : (
                      paginatedSystem.map((log) => (
                      <tr key={log.id} className="border-t hover:bg-muted/50">
                        <td className="p-2 whitespace-nowrap text-muted-foreground">
                            {formatTimestamp(log.timestamp, "MM/dd HH:mm")}
                        </td>
                        <td className="p-2">
                          <span className={`px-2 py-0.5 rounded text-xs font-medium uppercase
                               ${log.level === 'error' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' :
                                log.level === 'security' ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400' :
                                  log.level === 'warn' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' :
                                    'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'}`}>
                            {log.level}
                          </span>
                        </td>
                        <td className="p-2 font-mono text-xs">{log.source}</td>
                          <td className="p-2 max-w-[250px] truncate" title={log.message}>{log.message}</td>
                          <td className="p-2 text-xs text-muted-foreground max-w-[150px] truncate">
                            {log.context ? JSON.stringify(log.context) : "-"}
                          </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {systemTotalPages > 1 && (
              <Pagination
                current={systemPage}
                total={systemTotalPages}
                totalItems={systemTotal}
                onPrev={() => setSystemPage(p => Math.max(1, p - 1))}
                onNext={() => setSystemPage(p => Math.min(systemTotalPages, p + 1))}
              />
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
