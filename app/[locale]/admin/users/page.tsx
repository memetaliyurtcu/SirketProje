"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/components/auth-provider"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Users,
  UserPlus,
  Shield,
  Edit2,
  Trash2,
  Loader2,
  AlertCircle,
  CheckCircle,
  ShieldAlert,
  UserCheck,
} from "lucide-react"
import type { AdminUser, UserRole } from "@/lib/types"
import { ContentViewTracker } from "@/components/content-view-tracker"

interface AdminUserWithDates extends Omit<AdminUser, "createdAt" | "updatedAt"> {
  createdAt: string
  updatedAt: string
}

export default function AdminUsersPage() {
  const { isAdmin, sessionUser } = useAuth()
  const [users, setUsers] = useState<AdminUserWithDates[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  // New user form
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [createLoading, setCreateLoading] = useState(false)
  const [newUser, setNewUser] = useState({
    email: "",
    password: "",
    displayName: "",
    role: "editor" as UserRole,
  })

  // Edit user
  const [editingUser, setEditingUser] = useState<AdminUserWithDates | null>(null)
  const [editLoading, setEditLoading] = useState(false)

  // Delete user
  const [deletingUser, setDeletingUser] = useState<AdminUserWithDates | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const fetchUsers = async () => {
    try {
      const response = await fetch("/api/admin/users")
      const data = await response.json()
      if (response.ok) {
        setUsers(data.users)
      } else {
        setError(data.error || "Failed to fetch users")
      }
    } catch {
      setError("Failed to fetch users")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isAdmin) {
      fetchUsers()
    } else {
      setLoading(false)
    }
  }, [isAdmin])

  const handleCreateUser = async () => {
    setCreateLoading(true)
    setError("")

    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newUser),
      })

      const data = await response.json()

      if (response.ok) {
        setSuccess("User created successfully")
        setIsCreateOpen(false)
        setNewUser({ email: "", password: "", displayName: "", role: "editor" })
        fetchUsers()
      } else {
        setError(data.error || "Failed to create user")
      }
    } catch {
      setError("Failed to create user")
    } finally {
      setCreateLoading(false)
    }
  }

  const handleUpdateUser = async () => {
    if (!editingUser) return
    setEditLoading(true)
    setError("")

    try {
      const response = await fetch(`/api/admin/users/${editingUser.uid}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: editingUser.role,
          isActive: editingUser.isActive,
          displayName: editingUser.displayName,
        }),
      })

      const data = await response.json()

      if (response.ok) {
        setSuccess("User updated successfully")
        setEditingUser(null)
        fetchUsers()
      } else {
        setError(data.error || "Failed to update user")
      }
    } catch {
      setError("Failed to update user")
    } finally {
      setEditLoading(false)
    }
  }

  const handleDeleteUser = async () => {
    if (!deletingUser) return
    setDeleteLoading(true)
    setError("")

    try {
      const response = await fetch(`/api/admin/users/${deletingUser.uid}`, {
        method: "DELETE",
      })

      const data = await response.json()

      if (response.ok) {
        setSuccess("User deleted successfully")
        setDeletingUser(null)
        fetchUsers()
      } else {
        setError(data.error || "Failed to delete user")
      }
    } catch {
      setError("Failed to delete user")
    } finally {
      setDeleteLoading(false)
    }
  }

  // Clear messages after 5 seconds
  useEffect(() => {
    if (error || success) {
      const timer = setTimeout(() => {
        setError("")
        setSuccess("")
      }, 5000)
      return () => clearTimeout(timer)
    }
  }, [error, success])

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
              <ShieldAlert className="w-8 h-8 text-destructive" />
            </div>
            <CardTitle>Admin Access Required</CardTitle>
            <CardDescription>Only administrators can manage users.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <ContentViewTracker contentId="admin-users-list" contentType="admin_page" />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Admin Users</h1>
          <p className="text-muted-foreground">Manage administrator accounts and permissions</p>
        </div>

        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button>
              <UserPlus className="mr-2 h-4 w-4" />
              Add User
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Admin User</DialogTitle>
              <DialogDescription>Add a new administrator or editor to the system.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="user@example.com"
                  value={newUser.email}
                  onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Minimum 6 characters"
                  value={newUser.password}
                  onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="displayName">Display Name</Label>
                <Input
                  id="displayName"
                  placeholder="John Doe"
                  value={newUser.displayName}
                  onChange={(e) => setNewUser({ ...newUser, displayName: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="role">Role</Label>
                <Select
                  value={newUser.role}
                  onValueChange={(value: UserRole) => setNewUser({ ...newUser, role: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="editor">Editor</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Editors can create and edit content. Admins can also delete content and manage users.
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateUser} disabled={createLoading || !newUser.email || !newUser.password}>
                {createLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Create User
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="border-green-500/50 bg-green-500/10">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-700">{success}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4">
        {users.map((adminUser) => (
          <Card key={adminUser.uid} className={!adminUser.isActive ? "opacity-60" : ""}>
            <CardContent className="flex items-center justify-between p-4">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  {adminUser.role === "admin" ? (
                    <Shield className="h-5 w-5 text-primary" />
                  ) : (
                    <UserCheck className="h-5 w-5 text-primary" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{adminUser.displayName || adminUser.email}</p>
                    {adminUser.uid === sessionUser?.uid && (
                      <Badge variant="outline" className="text-xs">
                        You
                      </Badge>
                    )}
                    {!adminUser.isActive && <Badge variant="destructive">Inactive</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground">{adminUser.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <Badge variant={adminUser.role === "admin" ? "default" : "secondary"}>
                  {adminUser.role === "admin" ? "Admin" : "Editor"}
                </Badge>

                <div className="flex items-center gap-2">
                  <Dialog
                    open={editingUser?.uid === adminUser.uid}
                    onOpenChange={(open) => !open && setEditingUser(null)}
                  >
                    <DialogTrigger asChild>
                      <Button variant="ghost" size="icon" onClick={() => setEditingUser(adminUser)}>
                        <Edit2 className="h-4 w-4" />
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Edit User</DialogTitle>
                        <DialogDescription>Update user role and status.</DialogDescription>
                      </DialogHeader>
                      {editingUser && (
                        <div className="space-y-4 py-4">
                          <div className="space-y-2">
                            <Label>Email</Label>
                            <Input value={editingUser.email} disabled />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="edit-displayName">Display Name</Label>
                            <Input
                              id="edit-displayName"
                              value={editingUser.displayName || ""}
                              onChange={(e) => setEditingUser({ ...editingUser, displayName: e.target.value })}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="edit-role">Role</Label>
                            <Select
                              value={editingUser.role}
                              onValueChange={(value: UserRole) => setEditingUser({ ...editingUser, role: value })}
                              disabled={editingUser.uid === sessionUser?.uid}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="editor">Editor</SelectItem>
                                <SelectItem value="admin">Admin</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                              <Label>Active Status</Label>
                              <p className="text-xs text-muted-foreground">Inactive users cannot log in.</p>
                            </div>
                            <Switch
                              checked={editingUser.isActive}
                              onCheckedChange={(checked) => setEditingUser({ ...editingUser, isActive: checked })}
                              disabled={editingUser.uid === sessionUser?.uid}
                            />
                          </div>
                        </div>
                      )}
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setEditingUser(null)}>
                          Cancel
                        </Button>
                        <Button onClick={handleUpdateUser} disabled={editLoading}>
                          {editLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                          Save Changes
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>

                  <Dialog
                    open={deletingUser?.uid === adminUser.uid}
                    onOpenChange={(open) => !open && setDeletingUser(null)}
                  >
                    <DialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => setDeletingUser(adminUser)}
                        disabled={adminUser.uid === sessionUser?.uid}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Delete User</DialogTitle>
                        <DialogDescription>
                          Are you sure you want to delete {deletingUser?.displayName || deletingUser?.email}? This
                          action cannot be undone.
                        </DialogDescription>
                      </DialogHeader>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setDeletingUser(null)}>
                          Cancel
                        </Button>
                        <Button variant="destructive" onClick={handleDeleteUser} disabled={deleteLoading}>
                          {deleteLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                          Delete User
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {users.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <Users className="h-12 w-12 text-muted-foreground/50 mb-4" />
              <h3 className="font-medium text-lg">No admin users found</h3>
              <p className="text-sm text-muted-foreground">Create your first admin user to get started.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
