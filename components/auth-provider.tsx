"use client"

import type React from "react"
import { createContext, useContext, useEffect, useState, useCallback } from "react"
import { useRouter, usePathname } from "next/navigation"
import { onAuthStateChanged, type User, signOut as firebaseSignOut } from "firebase/auth"
import { auth } from "@/lib/client"
import type { UserRole } from "@/lib/types"

interface SessionUser {
  uid: string
  email: string
  displayName?: string
  role: UserRole
}

interface AuthContextType {
  user: User | null
  sessionUser: SessionUser | null
  loading: boolean
  isAdmin: boolean
  isEditor: boolean
  signOut: () => Promise<void>
  refreshSession: () => Promise<void>
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  sessionUser: null,
  loading: true,
  isAdmin: false,
  isEditor: false,
  signOut: async () => { },
  refreshSession: async () => { },
})

export function useAuth() {
  return useContext(AuthContext)
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const pathname = usePathname()

  const fetchSession = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/session")
      const data = await response.json()
      setSessionUser(data.user || null)
    } catch (error) {
      console.error("Error fetching session:", error)
      setSessionUser(null)
    }
  }, [])

  const signOut = useCallback(async () => {
    try {
      // Clear session state immediately
      setSessionUser(null)
      // Clear server session
      await fetch("/api/auth/logout", { method: "POST" })
      // Then sign out from Firebase - this will trigger onAuthStateChanged
      await firebaseSignOut(auth)
      // Navigate to login
      router.push("/admin/login")
    } catch (error) {
      console.error("Error signing out:", error)
    }
  }, [router])

  const refreshSession = useCallback(async () => {
    const currentUser = auth.currentUser
    if (currentUser) {
      const idToken = await currentUser.getIdToken(true)
      await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      })
      await fetchSession()
    }
  }, [fetchSession])

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser)

      if (firebaseUser) {
        // Set loading while we create/verify the session
        setLoading(true)
        try {
          // Always create a fresh session when auth state changes to logged in
          // This ensures the role is fetched fresh from Firestore
          const idToken = await firebaseUser.getIdToken(true)
          const response = await fetch("/api/auth/session", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ idToken }),
          })
          const data = await response.json()

          if (data.user) {
            setSessionUser(data.user)
            console.log('[AuthProvider] Session created for user:', data.user.email, 'role:', data.user.role)
          } else {
            // If POST fails, try GET as fallback
            await fetchSession()
          }
        } catch (error) {
          console.error("Error creating session:", error)
          // Fallback to fetching existing session
          await fetchSession()
        }
      } else {
        setSessionUser(null)
      }

      setLoading(false)
    })

    return () => unsubscribe()
  }, [fetchSession])

  useEffect(() => {
    // Check if on login or denied page (with or without locale prefix)
    const isLoginPage = pathname === "/admin/login" || pathname?.endsWith("/admin/login")
    const isDeniedPage = pathname === "/admin/denied" || pathname?.endsWith("/admin/denied")

    // Redirect to login if not authenticated and not on login/denied page
    if (!loading && !sessionUser && !isLoginPage && !isDeniedPage) {
      router.push("/admin/login")
    }
  }, [loading, sessionUser, pathname, router])

  const value: AuthContextType = {
    user,
    sessionUser,
    loading,
    isAdmin: sessionUser?.role === "admin",
    isEditor: sessionUser?.role === "admin" || sessionUser?.role === "editor",
    signOut,
    refreshSession,
  }

  // Show loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    )
  }

  // Show login page without auth check (handles locale prefixes)
  const isLoginPage = pathname === "/admin/login" || pathname?.endsWith("/admin/login")
  if (isLoginPage) {
    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  }

  // Redirect if not authenticated
  if (!sessionUser) {
    return null
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
