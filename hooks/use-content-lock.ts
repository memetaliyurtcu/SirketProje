"use client"

import { useCallback, useEffect, useRef, useState } from "react"

export interface LockState {
  /** Whether any user (including the current one) holds the lock */
  locked: boolean
  /** True if the current user holds the lock */
  ownedByMe: boolean
  /** Email of whoever holds the lock, if not the current user */
  lockedByEmail?: string
  expiresAt?: string
  /** Error acquiring the lock */
  error?: string
}

interface UseContentLockOptions {
  targetType: string
  targetId: string
  /** How often to heartbeat the lock in ms. Default: 10 minutes. */
  heartbeatMs?: number
  /** Whether to automatically acquire on mount. Default: true. */
  autoAcquire?: boolean
}

interface UseContentLockReturn extends LockState {
  acquire: () => Promise<void>
  release: () => Promise<void>
}

export function useContentLock({
  targetType,
  targetId,
  heartbeatMs = 10 * 60 * 1000,
  autoAcquire = true,
}: UseContentLockOptions): UseContentLockReturn {
  const [state, setState] = useState<LockState>({ locked: false, ownedByMe: false })
  const heartbeatRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const mountedRef = useRef(true)

  const acquire = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/lock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetType, targetId }),
      })

      if (!mountedRef.current) return

      if (res.status === 409) {
        const data = await res.json()
        setState({
          locked: true,
          ownedByMe: false,
          lockedByEmail: data.lockedByEmail as string | undefined,
          expiresAt: data.expiresAt as string | undefined,
        })
        return
      }

      if (!res.ok) {
        const data = await res.json()
        setState((prev) => ({ ...prev, error: (data.error as string) || "Failed to acquire lock" }))
        return
      }

      const data = await res.json()
      setState({ locked: true, ownedByMe: true, expiresAt: data.expiresAt as string | undefined })
    } catch {
      if (mountedRef.current) {
        setState((prev) => ({ ...prev, error: "Network error acquiring lock" }))
      }
    }
  }, [targetType, targetId])

  const release = useCallback(async () => {
    // Clear heartbeat immediately
    if (heartbeatRef.current) {
      clearInterval(heartbeatRef.current)
      heartbeatRef.current = null
    }

    try {
      await fetch("/api/admin/lock", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetType, targetId }),
      })
    } catch {
      // Best-effort — the lock will expire on its own
    }

    if (mountedRef.current) {
      setState({ locked: false, ownedByMe: false })
    }
  }, [targetType, targetId])

  useEffect(() => {
    mountedRef.current = true

    if (autoAcquire) {
      void acquire()
    }

    return () => {
      mountedRef.current = false
      if (heartbeatRef.current) clearInterval(heartbeatRef.current)
      // Release on unmount (best-effort, not awaited — page navigation)
      void fetch("/api/admin/lock", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetType, targetId }),
        keepalive: true,
      })
    }
  }, [targetType, targetId, autoAcquire, acquire])

  // Heartbeat: re-acquire periodically so the lock doesn't expire while editing
  useEffect(() => {
    if (!state.ownedByMe) return

    heartbeatRef.current = setInterval(() => {
      void acquire()
    }, heartbeatMs)

    return () => {
      if (heartbeatRef.current) clearInterval(heartbeatRef.current)
    }
  }, [state.ownedByMe, heartbeatMs, acquire])

  return { ...state, acquire, release }
}
