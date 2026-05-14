"use client"

import { useState, useEffect, useCallback } from "react"
import { Search, Mail, MailOpen, Trash2, MoreHorizontal, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { adminApi, type ContactMessage } from "@/lib/api-client"
import { format } from "date-fns"
import { ContentViewTracker } from "@/components/content-view-tracker"

// Extended type for local state with Date
interface Message extends Omit<ContactMessage, "createdAt"> {
  createdAt: Date
}

export default function AdminMessagesPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  const fetchMessages = useCallback(async () => {
    try {
      const messagesList = await adminApi.messages.list()
      // Convert string dates to Date objects
      const messagesWithDates = messagesList.map((msg) => ({
        ...msg,
        createdAt: msg.createdAt ? new Date(msg.createdAt) : new Date(),
      }))
      setMessages(messagesWithDates)
    } catch (error) {
      console.error("Error fetching messages:", error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchMessages()
  }, [fetchMessages])

  const handleMarkAsRead = async (messageId: string, currentStatus: boolean) => {
    try {
      await adminApi.messages.markRead(messageId, !currentStatus)
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, isRead: !currentStatus } : m))
      )
    } catch (error) {
      console.error("Error updating message:", error)
    }
  }

  const handleOpenMessage = async (message: Message) => {
    setSelectedMessage(message)
    if (!message.isRead) {
      await handleMarkAsRead(message.id, false)
    }
  }

  const handleDelete = async () => {
    if (!deleteId) return
    setDeleting(true)
    try {
      await adminApi.messages.delete(deleteId)
      setMessages((prev) => prev.filter((m) => m.id !== deleteId))
      setDeleteId(null)
      if (selectedMessage?.id === deleteId) {
        setSelectedMessage(null)
      }
    } catch (error) {
      console.error("Error deleting message:", error)
    } finally {
      setDeleting(false)
    }
  }

  const filteredMessages = messages.filter(
    (msg) =>
      msg.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      msg.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      msg.message.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const unreadCount = messages.filter((m) => !m.isRead).length

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <ContentViewTracker contentId="admin-messages-list" contentType="admin_page" />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Messages</h1>
          <p className="text-muted-foreground">
            Contact form submissions{" "}
            {unreadCount > 0 && <Badge className="ml-2">{unreadCount} unread</Badge>}
          </p>
        </div>
      </div>

      <Card className="border-border/50">
        <CardHeader>
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search messages..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardHeader>
        <CardContent>
          {filteredMessages.length === 0 ? (
            <div className="text-center py-12">
              <Mail className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">No messages found</h3>
              <p className="text-muted-foreground">
                {messages.length === 0
                  ? "Messages from the contact form will appear here."
                  : "Try adjusting your search."}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[30px]"></TableHead>
                  <TableHead>From</TableHead>
                  <TableHead>Message</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredMessages.map((msg) => (
                  <TableRow
                    key={msg.id}
                    className={`cursor-pointer ${!msg.isRead ? "bg-primary/5" : ""}`}
                    onClick={() => handleOpenMessage(msg)}
                  >
                    <TableCell>
                      {msg.isRead ? (
                        <MailOpen className="w-4 h-4 text-muted-foreground" />
                      ) : (
                        <Mail className="w-4 h-4 text-primary" />
                      )}
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className={`font-medium ${!msg.isRead ? "text-foreground" : "text-muted-foreground"}`}>
                          {msg.name}
                        </p>
                        <p className="text-xs text-muted-foreground">{msg.email}</p>
                      </div>
                    </TableCell>
                    <TableCell className="max-w-md">
                      <p className="text-muted-foreground truncate">{msg.message}</p>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {format(msg.createdAt, "MMM d, yyyy")}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="w-4 h-4" />
                            <span className="sr-only">Actions</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation()
                              handleMarkAsRead(msg.id, msg.isRead)
                            }}
                          >
                            {msg.isRead ? (
                              <>
                                <Mail className="mr-2 w-4 h-4" />
                                Mark as Unread
                              </>
                            ) : (
                              <>
                                <MailOpen className="mr-2 w-4 h-4" />
                                Mark as Read
                              </>
                            )}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-destructive"
                            onClick={(e) => {
                              e.stopPropagation()
                              setDeleteId(msg.id)
                            }}
                          >
                            <Trash2 className="mr-2 w-4 h-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Message Detail Dialog */}
      <Dialog open={!!selectedMessage} onOpenChange={() => setSelectedMessage(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Message from {selectedMessage?.name}</DialogTitle>
            <DialogDescription>{selectedMessage?.email}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="text-sm text-muted-foreground">
              {selectedMessage && format(selectedMessage.createdAt, "MMMM d, yyyy 'at' h:mm a")}
            </div>
            {selectedMessage?.subject && (
              <div>
                <strong className="text-foreground">Subject:</strong>{" "}
                <span className="text-muted-foreground">{selectedMessage.subject}</span>
              </div>
            )}
            <p className="text-foreground whitespace-pre-wrap">{selectedMessage?.message}</p>
            <div className="flex gap-2 pt-4">
              <Button asChild>
                <a href={`mailto:${selectedMessage?.email}?subject=Re: ${selectedMessage?.subject || "Your inquiry"}`}>
                  Reply via Email
                </a>
              </Button>
              <Button variant="outline" onClick={() => setSelectedMessage(null)}>
                Close
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Message</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this message? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={deleting}>
              {deleting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
