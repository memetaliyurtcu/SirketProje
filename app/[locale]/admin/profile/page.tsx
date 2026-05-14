"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/components/auth-provider"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { User, Mail, Shield, Calendar, Save, Loader2 } from "lucide-react"
import { client } from "@/lib/api-client"
import { toast } from "sonner"

export default function AdminProfilePage() {
  const { sessionUser, user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [displayName, setDisplayName] = useState("")
  const [userData, setUserData] = useState<{
    createdAt?: Date
    lastLogin?: Date
  }>({})

  useEffect(() => {
    async function fetchUserData() {
      if (!sessionUser?.uid) return

      try {
        const response = await client.get("/profile")
        if (response.data.user) {
          const data = response.data.user
          setDisplayName(data.displayName || sessionUser.email?.split("@")[0] || "")
          setUserData({
            createdAt: data.createdAt ? new Date(data.createdAt) : undefined,
            lastLogin: data.lastLogin ? new Date(data.lastLogin) : undefined,
          })
        } else {
          setDisplayName(sessionUser.email?.split("@")[0] || "")
        }
      } catch (error) {
        console.error("Error fetching user data:", error)
        setDisplayName(sessionUser.email?.split("@")[0] || "")
      } finally {
        setLoading(false)
      }
    }

    fetchUserData()
  }, [sessionUser])

  const handleSave = async () => {
    if (!sessionUser?.uid) return

    setSaving(true)
    try {
      await client.put("/profile", { displayName: displayName.trim() })
      toast.success("Profile updated successfully!")
    } catch (error) {
      console.error("Error updating profile:", error)
      toast.error("Failed to update profile")
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  const initials = (displayName || sessionUser?.email || "U")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .substring(0, 2)

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Profile</h1>
        <p className="text-muted-foreground">Manage your account settings</p>
      </div>

      {/* Profile Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="w-5 h-5" />
            Account Information
          </CardTitle>
          <CardDescription>Your personal information and role</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Avatar Section */}
          <div className="flex items-center gap-4">
            <Avatar className="w-20 h-20">
              <AvatarImage src={user?.photoURL || undefined} />
              <AvatarFallback className="text-xl">{initials}</AvatarFallback>
            </Avatar>
            <div>
              <h3 className="font-semibold text-lg">{displayName || sessionUser?.email}</h3>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant={sessionUser?.role === "admin" ? "default" : "secondary"}>
                  <Shield className="w-3 h-3 mr-1" />
                  {sessionUser?.role === "admin" ? "Administrator" : "Editor"}
                </Badge>
              </div>
            </div>
          </div>

          {/* Form Fields */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="displayName">Display Name</Label>
              <Input
                id="displayName"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Enter your display name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-muted-foreground" />
                <Input id="email" value={sessionUser?.email || ""} disabled className="bg-muted" />
              </div>
              <p className="text-xs text-muted-foreground">
                Email cannot be changed. Contact an administrator if needed.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Member Since</Label>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="w-4 h-4" />
                  {userData.createdAt?.toLocaleDateString() || "Unknown"}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Last Login</Label>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="w-4 h-4" />
                  {userData.lastLogin?.toLocaleDateString() || "Unknown"}
                </div>
              </div>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end pt-4 border-t">
            <Button onClick={handleSave} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Save Changes
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
