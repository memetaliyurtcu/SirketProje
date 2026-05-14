"use client"

import { useCallback, useEffect, useRef, useState } from "react"

type AutoSaveState = "idle" | "pending" | "saving" | "saved" | "error"

interface UseAutoSaveOptions<T> {
  /** Values to watch for changes. */
  data: T
  /** Async function that performs the actual save. */
  onSave: (data: T) => Promise<void>
  /** Debounce delay in ms before auto-save fires. Default: 2000. */
  debounceMs?: number
  /** Whether auto-save is currently enabled. Default: true. */
  enabled?: boolean
}

interface UseAutoSaveReturn {
  state: AutoSaveState
  lastSavedAt: Date | null
  /** Manually trigger a save, bypassing the debounce. */
  saveNow: () => Promise<void>
}

/**
 * Watches `data` for changes and debounce-saves using `onSave`.
 * Only saves when data actually changes (deep equality via JSON).
 */
export function useAutoSave<T>({
  data,
  onSave,
  debounceMs = 2000,
  enabled = true,
}: UseAutoSaveOptions<T>): UseAutoSaveReturn {
  const [state, setState] = useState<AutoSaveState>("idle")
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null)

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastSavedDataRef = useRef<string | null>(null)
  const dataRef = useRef(data)
  const onSaveRef = useRef(onSave)

  // Keep refs current without triggering effects
  dataRef.current = data
  onSaveRef.current = onSave

  const performSave = useCallback(async () => {
    const serialized = JSON.stringify(dataRef.current)
    if (serialized === lastSavedDataRef.current) return

    setState("saving")
    try {
      await onSaveRef.current(dataRef.current)
      lastSavedDataRef.current = serialized
      setLastSavedAt(new Date())
      setState("saved")
    } catch {
      setState("error")
    }
  }, [])

  const saveNow = useCallback(async () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    await performSave()
  }, [performSave])

  useEffect(() => {
    if (!enabled) return

    const serialized = JSON.stringify(data)
    if (serialized === lastSavedDataRef.current) return

    setState("pending")

    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      void performSave()
    }, debounceMs)

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [data, debounceMs, enabled, performSave])

  return { state, lastSavedAt, saveNow }
}
