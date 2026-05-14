"use client"

import { useEffect, useCallback } from "react"

type ModifierKey = "ctrl" | "meta" | "shift" | "alt"

interface ShortcutOptions {
  /** Key string — e.g. "s", "k", "Enter" */
  key: string
  /** Required modifier keys. Default: [] (none required) */
  modifiers?: ModifierKey[]
  /** Whether to call e.preventDefault(). Default: true */
  preventDefault?: boolean
  /** Disable the shortcut when an input/textarea/select/contenteditable is focused */
  ignoreInputs?: boolean
}

/**
 * Register a keyboard shortcut for the lifetime of the component.
 *
 * @example
 * // Ctrl+S / Cmd+S save shortcut
 * useKeyboardShortcut({ key: "s", modifiers: ["ctrl"] }, onSave)
 */
export function useKeyboardShortcut(
  options: ShortcutOptions,
  handler: (e: KeyboardEvent) => void,
): void {
  const { key, modifiers = [], preventDefault = true, ignoreInputs = true } = options

  const onKeyDown = useCallback(
    (e: KeyboardEvent) => {
      // Optionally ignore when focus is inside an input element
      if (ignoreInputs) {
        const target = e.target as HTMLElement | null
        if (
          target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.tagName === "SELECT" ||
            target.isContentEditable)
        ) {
          return
        }
      }

      const keyMatches = e.key.toLowerCase() === key.toLowerCase()
      const ctrlMatches = !modifiers.includes("ctrl") || e.ctrlKey
      const metaMatches = !modifiers.includes("meta") || e.metaKey
      const shiftMatches = !modifiers.includes("shift") || e.shiftKey
      const altMatches = !modifiers.includes("alt") || e.altKey

      // Also treat Ctrl as Cmd on macOS (and vice versa) for cross-platform shortcuts
      const ctrlOrMeta =
        modifiers.includes("ctrl") && (e.ctrlKey || e.metaKey)

      const allModifiersMatch = modifiers.includes("ctrl")
        ? keyMatches && ctrlOrMeta && shiftMatches && altMatches
        : keyMatches && ctrlMatches && metaMatches && shiftMatches && altMatches

      if (allModifiersMatch) {
        if (preventDefault) e.preventDefault()
        handler(e)
      }
    },
    [key, modifiers, preventDefault, ignoreInputs, handler],
  )

  useEffect(() => {
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [onKeyDown])
}

/**
 * Pre-wired admin shortcuts. Call once in the top-level admin layout.
 *
 * Current bindings:
 *   Ctrl/Cmd + K — focus the global search input (if present)
 *   Ctrl/Cmd + / — toggle keyboard shortcut cheat-sheet (future)
 */
export function useAdminKeyboardShortcuts(options: {
  onSearch?: () => void
  onSave?: () => void
}) {
  useKeyboardShortcut(
    { key: "k", modifiers: ["ctrl"], ignoreInputs: false },
    options.onSearch ?? (() => {
      const searchInput = document.querySelector<HTMLInputElement>("[data-search-input]")
      searchInput?.focus()
    }),
  )

  useKeyboardShortcut(
    { key: "s", modifiers: ["ctrl"], ignoreInputs: false },
    options.onSave ?? (() => {}),
  )
}
