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

interface AuthSessionContextType {
  user: User | null
  sessionUser: SessionUser | null
  loading: boolean
  isAdmin: boolean
  isEditor: boolean
  signIn: (idToken: string) => Promise<boolean>
  signOut: () => Promise<void>
  refreshSession: () => Promise<void>
}

const AuthSessionContext = createContext<AuthSessionContextType>({
  user: null,
  sessionUser: null,
  loading: true,
  isAdmin: false,
  isEditor: false,
  signIn: async () => false,
  signOut: async () => {},
  refreshSession: async () => {},
})

export function useAuthSession() {
  return useContext(AuthSessionContext)
}

export function AuthSessionProvider({ children }: { children: React.ReactNode }) {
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
      return data.user || null
    } catch (error) {
      console.error("Error fetching session:", error)
      setSessionUser(null)
      return null
    }
  }, [])

  const signIn = useCallback(async (idToken: string): Promise<boolean> => {
    try {
      const response = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      })
      
      if (response.ok) {
        const sessionData = await fetchSession()
        return !!sessionData
      }
      return false
    } catch (error) {
      console.error("Error signing in:", error)
      return false
    }
  }, [fetchSession])

  const signOut = useCallback(async () => {
    try {
      // Clear server session first
      await fetch("/api/auth/logout", { method: "POST" })
      // Then sign out from Firebase
      await firebaseSignOut(auth)
      setSessionUser(null)
      router.push("/admin/login")
    } catch (error) {
      console.error("Error signing out:", error)
    }
  }, [router])

  const refreshSession = useCallback(async () => {
    const currentUser = auth.currentUser
    if (currentUser) {
      const idToken = await currentUser.getIdToken(true)
      await signIn(idToken)
    }
  }, [signIn])

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser)

      if (firebaseUser) {
        await fetchSession()
      } else {
        setSessionUser(null)
      }

      setLoading(false)
    })

    return () => unsubscribe()
  }, [fetchSession])

  // Handle redirects for protected routes
  useEffect(() => {
    const isAdminRoute = pathname?.startsWith("/admin")
    const isLoginPage = pathname === "/admin/login"
    const isDeniedPage = pathname === "/admin/denied"

    if (!loading && isAdminRoute && !isLoginPage && !isDeniedPage && !sessionUser) {
      router.push("/admin/login")
    }
  }, [loading, sessionUser, pathname, router])

  const value: AuthSessionContextType = {
    user,
    sessionUser,
    loading,
    isAdmin: sessionUser?.role === "admin",
    isEditor: sessionUser?.role === "admin" || sessionUser?.role === "editor",
    signIn,
    signOut,
    refreshSession,
  }

  return <AuthSessionContext.Provider value={value}>{children}</AuthSessionContext.Provider>
}
