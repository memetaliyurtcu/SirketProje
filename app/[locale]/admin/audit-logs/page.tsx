"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useAuth } from "@/components/auth-provider"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Loader2,
  History,
  LogIn,
  LogOut,
  Plus,
  Pencil,
  Trash2,
  Upload,
  Eye,
  ShieldAlert,
  FileText,
  Calendar,
  Download,
  Mail,
  Users,
} from "lucide-react"
import type { AuditLog } from "@/lib/types"
import { ContentViewTracker } from "@/components/content-view-tracker"

interface AuditLogWithDate extends Omit<AuditLog, "timestamp"> {
  timestamp: string
}

const actionIcons: Record<string, React.ReactNode> = {
  login: <LogIn className="h-4 w-4" />,
  logout: <LogOut className="h-4 w-4" />,
  create: <Plus className="h-4 w-4" />,
  update: <Pencil className="h-4 w-4" />,
  delete: <Trash2 className="h-4 w-4" />,
  upload: <Upload className="h-4 w-4" />,
  mark_read: <Eye className="h-4 w-4" />,
  mark_unread: <Eye className="h-4 w-4" />,
}

const targetTypeIcons: Record<string, React.ReactNode> = {
  auth: <LogIn className="h-4 w-4" />,
  event: <Calendar className="h-4 w-4" />,
  publication: <FileText className="h-4 w-4" />,
  download: <Download className="h-4 w-4" />,
  message: <Mail className="h-4 w-4" />,
  adminUser: <Users className="h-4 w-4" />,
  file: <Upload className="h-4 w-4" />,
}

const actionColors: Record<string, string> = {
  login: "bg-green-500/10 text-green-700",
  logout: "bg-gray-500/10 text-gray-700",
  create: "bg-blue-500/10 text-blue-700",
  update: "bg-yellow-500/10 text-yellow-700",
  delete: "bg-red-500/10 text-red-700",
  upload: "bg-purple-500/10 text-purple-700",
  mark_read: "bg-gray-500/10 text-gray-700",
  mark_unread: "bg-gray-500/10 text-gray-700",
}

export default function AuditLogsPage() {
  const { isAdmin } = useAuth()
  const [logs, setLogs] = useState<AuditLogWithDate[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<string>("all")

  useEffect(() => {
    if (isAdmin) {
      fetchLogs()
    } else {
      setLoading(false)
    }
  }, [isAdmin, filter])

  const fetchLogs = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ limit: "100" })
      if (filter !== "all") {
        params.set("targetType", filter)
      }

      const response = await fetch(`/api/admin/audit-logs?${params}`)
      const data = await response.json()
      if (response.ok) {
        setLogs(data.logs)
      }
    } catch (error) {
      console.error("Error fetching audit logs:", error)
    } finally {
      setLoading(false)
    }
  }

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp)
    return date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
              <ShieldAlert className="w-8 h-8 text-destructive" />
            </div>
            <CardTitle>Admin Access Required</CardTitle>
            <CardDescription>Only administrators can view audit logs.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <ContentViewTracker contentId="admin-audit-logs" contentType="admin_page" />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Audit Logs</h1>
          <p className="text-muted-foreground">Track all administrative actions in the system</p>
        </div>

        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Actions</SelectItem>
            <SelectItem value="auth">Authentication</SelectItem>
            <SelectItem value="event">Events</SelectItem>
            <SelectItem value="publication">Publications</SelectItem>
            <SelectItem value="download">Downloads</SelectItem>
            <SelectItem value="message">Messages</SelectItem>
            <SelectItem value="adminUser">Admin Users</SelectItem>
            <SelectItem value="file">File Uploads</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center min-h-[200px]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : logs.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <History className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="font-medium text-lg">No audit logs found</h3>
            <p className="text-sm text-muted-foreground">Actions will appear here as they happen.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {logs.map((log) => (
            <Card key={log.id} className="hover:bg-muted/30 transition-colors">
              <CardContent className="flex items-center gap-4 p-4">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center ${actionColors[log.action] || "bg-gray-500/10"}`}
                >
                  {actionIcons[log.action] || <History className="h-4 w-4" />}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium">{log.actorEmail}</span>
                    <Badge variant="outline" className="text-xs">
                      {log.action}
                    </Badge>
                    <div className="flex items-center gap-1 text-muted-foreground">
                      {targetTypeIcons[log.targetType]}
                      <span className="text-sm">{log.targetType}</span>
                    </div>
                  </div>
                  {log.metadata && Object.keys(log.metadata).length > 0 && (
                    <p className="text-sm text-muted-foreground truncate">
                      {String(log.metadata.title ||
                        log.metadata.email ||
                        log.metadata.originalName ||
                        JSON.stringify(log.metadata))}
                    </p>
                  )}
                </div>

                <div className="text-sm text-muted-foreground whitespace-nowrap">{formatTimestamp(log.timestamp)}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
