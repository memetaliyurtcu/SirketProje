"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Palette, Plus, Check, Trash2, Loader2, Eye, Pencil } from "lucide-react"
import { client } from "@/lib/api-client"
import { toast } from "sonner"
import { PRESET_PALETTES, generateTokensFromHex, type CustomTheme } from "@/lib/themes"
import { ThemeComponentPreview } from "@/components/admin/theme-component-preview"

interface ThemeState {
  activeThemeId: string
  customThemes: CustomTheme[]
}

const emptyForm = (): Omit<CustomTheme, "light" | "dark"> & {
  primary: string
  accent: string
} => ({
  id: "",
  name: "",
  description: "",
  primary: "#2563eb",
  accent: "#16a34a",
  createdAt: new Date().toISOString(),
})

export default function ThemesPage() {
  const [state, setState] = useState<ThemeState>({ activeThemeId: "forest", customThemes: [] })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm())
  const [previewTokens, setPreviewTokens] = useState<{
    light: Record<string, string>
    dark: Record<string, string>
  } | null>(null)

  const fetch = useCallback(async () => {
    try {
      const res = await client.get("/themes")
      setState(res.data)
    } catch {
      toast.error("Failed to load theme settings")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetch()
  }, [fetch])

  // Live preview whenever primary/accent change
  useEffect(() => {
    if (!dialogOpen) return
    try {
      const tokens = generateTokensFromHex(form.primary, form.accent)
      setPreviewTokens(tokens)
    } catch {
      setPreviewTokens(null)
    }
  }, [form.primary, form.accent, dialogOpen])

  async function activate(themeId: string) {
    setSaving(true)
    try {
      await client.put("/themes", { ...state, activeThemeId: themeId })
      setState((prev) => ({ ...prev, activeThemeId: themeId }))
      toast.success("Theme activated — reload the page to see it applied")
    } catch {
      toast.error("Failed to activate theme")
    } finally {
      setSaving(false)
    }
  }

  function openCreate() {
    setEditingId(null)
    setForm(emptyForm())
    setDialogOpen(true)
  }

  function openEdit(theme: CustomTheme & { primary?: string; accent?: string }) {
    setEditingId(theme.id)
    // Reconstruct primary/accent from tokens if possible; fall back to brand tokens
    const primary = theme.light["--primary"] ?? "#2563eb"
    const accent = theme.light["--accent"] ?? "#16a34a"
    setForm({
      id: theme.id,
      name: theme.name,
      description: theme.description ?? "",
      primary,
      accent,
      createdAt: theme.createdAt ?? new Date().toISOString(),
    })
    setDialogOpen(true)
  }

  async function saveCustomTheme() {
    if (!form.name.trim() || !form.id.trim()) {
      toast.error("Name and ID are required")
      return
    }
    if (PRESET_PALETTES.some((p) => p.id === form.id)) {
      toast.error("ID conflicts with a built-in preset")
      return
    }

    const tokens = generateTokensFromHex(form.primary, form.accent)
    const newTheme: CustomTheme = {
      id: form.id.trim().toLowerCase().replace(/\s+/g, "-"),
      name: form.name.trim(),
      description: form.description?.trim() || undefined,
      light: tokens.light,
      dark: tokens.dark,
      createdAt: form.createdAt,
    }

    const updatedCustom = editingId
      ? state.customThemes.map((t) => (t.id === editingId ? newTheme : t))
      : [...state.customThemes, newTheme]

    setSaving(true)
    try {
      await client.put("/themes", { ...state, customThemes: updatedCustom })
      setState((prev) => ({ ...prev, customThemes: updatedCustom }))
      setDialogOpen(false)
      toast.success(editingId ? "Theme updated" : "Custom theme created")
    } catch {
      toast.error("Failed to save theme")
    } finally {
      setSaving(false)
    }
  }

  async function deleteCustomTheme(themeId: string) {
    const updatedCustom = state.customThemes.filter((t) => t.id !== themeId)
    const activeId = state.activeThemeId === themeId ? "forest" : state.activeThemeId
    setSaving(true)
    try {
      await client.put("/themes", { activeThemeId: activeId, customThemes: updatedCustom })
      setState({ activeThemeId: activeId, customThemes: updatedCustom })
      toast.success("Theme deleted")
    } catch {
      toast.error("Failed to delete theme")
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-8 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Palette className="h-6 w-6" /> Theme Palette
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Choose a color palette for the site. Changes apply to all visitors.
          </p>
        </div>
      </div>

      {/* Preset palettes */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Built-in Presets</CardTitle>
          <CardDescription>Ready-made palettes — click to activate.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {PRESET_PALETTES.map((palette) => {
            const isActive = state.activeThemeId === palette.id
            return (
              <div
                key={palette.id}
                className={`relative rounded-xl border-2 p-4 cursor-pointer transition-all hover:shadow-md ${
                  isActive ? "border-primary shadow-md" : "border-border hover:border-primary/40"
                }`}
                onClick={() => !saving && activate(palette.id)}
              >
                {isActive && (
                  <span className="absolute top-2 right-2 flex items-center gap-1 bg-primary text-primary-foreground text-xs rounded-full px-2 py-0.5 font-medium">
                    <Check className="h-3 w-3" /> Active
                  </span>
                )}
                <p className="font-semibold text-sm">{palette.name}</p>
                <p className="text-xs text-muted-foreground mt-0.5 mb-3">{palette.description}</p>
                {/* Swatch strip */}
                <div className="flex gap-1.5 h-5">
                  {palette.swatches.map((swatch, i) => (
                    <div
                      key={i}
                      className="flex-1 rounded"
                      style={{ background: swatch }}
                      title={swatch}
                    />
                  ))}
                </div>
              </div>
            )
          })}
        </CardContent>
      </Card>

      {/* Custom themes */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base">Custom Themes</CardTitle>
            <CardDescription>Build your own palette from two hex colors.</CardDescription>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" onClick={openCreate}>
                <Plus className="h-4 w-4 mr-1" /> New Theme
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingId ? "Edit Theme" : "Create Custom Theme"}</DialogTitle>
                <DialogDescription>
                  Pick a primary and accent color — all other tokens are generated automatically.
                </DialogDescription>
              </DialogHeader>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4">
                {/* Form */}
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label>Theme Name</Label>
                    <Input
                      placeholder="My Brand Theme"
                      value={form.name}
                      onChange={(e) => {
                        const name = e.target.value
                        setForm((prev) => ({
                          ...prev,
                          name,
                          id: editingId
                            ? prev.id
                            : name
                                .toLowerCase()
                                .replace(/\s+/g, "-")
                                .replace(/[^a-z0-9-]/g, ""),
                        }))
                      }}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>
                      ID{" "}
                      <span className="text-muted-foreground text-xs">
                        (auto-generated, unique)
                      </span>
                    </Label>
                    <Input
                      placeholder="my-brand-theme"
                      value={form.id}
                      onChange={(e) => setForm((prev) => ({ ...prev, id: e.target.value }))}
                      disabled={!!editingId}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>
                      Description <span className="text-muted-foreground text-xs">(optional)</span>
                    </Label>
                    <Input
                      placeholder="Brief description"
                      value={form.description}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, description: e.target.value }))
                      }
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>Primary Color</Label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={form.primary}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, primary: e.target.value }))
                          }
                          className="h-10 w-10 rounded border cursor-pointer"
                        />
                        <Input
                          value={form.primary}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, primary: e.target.value }))
                          }
                          className="font-mono text-sm"
                          maxLength={7}
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Accent Color</Label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={form.accent}
                          onChange={(e) => setForm((prev) => ({ ...prev, accent: e.target.value }))}
                          className="h-10 w-10 rounded border cursor-pointer"
                        />
                        <Input
                          value={form.accent}
                          onChange={(e) => setForm((prev) => ({ ...prev, accent: e.target.value }))}
                          className="font-mono text-sm"
                          maxLength={7}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Live preview */}
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                    <Eye className="h-3 w-3" /> Live Preview
                  </p>
                  {previewTokens ? (
                    <ThemeComponentPreview tokens={previewTokens.light} label="Light mode" />
                  ) : (
                    <div className="rounded-lg border p-4 text-sm text-muted-foreground">
                      Enter valid hex colors to see a preview.
                    </div>
                  )}
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={saveCustomTheme} disabled={saving}>
                  {saving && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                  {editingId ? "Save Changes" : "Create Theme"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardHeader>

        <CardContent>
          {state.customThemes.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              No custom themes yet. Create one using the button above.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {state.customThemes.map((theme) => {
                const isActive = state.activeThemeId === theme.id
                return (
                  <div
                    key={theme.id}
                    className={`relative rounded-xl border-2 p-4 transition-all ${
                      isActive ? "border-primary shadow-md" : "border-border"
                    }`}
                  >
                    {isActive && (
                      <span className="absolute top-2 right-2 flex items-center gap-1 bg-primary text-primary-foreground text-xs rounded-full px-2 py-0.5 font-medium">
                        <Check className="h-3 w-3" /> Active
                      </span>
                    )}

                    <p className="font-semibold text-sm">{theme.name}</p>
                    {theme.description && (
                      <p className="text-xs text-muted-foreground mt-0.5">{theme.description}</p>
                    )}
                    <Badge variant="outline" className="text-xs mt-1">
                      {theme.id}
                    </Badge>

                    {/* Swatch strip from tokens */}
                    <div className="flex gap-1.5 h-4 mt-3">
                      {[
                        theme.light["--primary"],
                        theme.light["--accent"],
                        theme.light["--secondary"],
                        theme.light["--muted"],
                      ]
                        .filter(Boolean)
                        .map((swatch, i) => (
                          <div key={i} className="flex-1 rounded" style={{ background: swatch }} />
                        ))}
                    </div>

                    <div className="flex items-center gap-2 mt-3">
                      <Button
                        size="sm"
                        variant={isActive ? "secondary" : "default"}
                        className="flex-1"
                        disabled={saving || isActive}
                        onClick={() => activate(theme.id)}
                      >
                        {isActive ? "Active" : "Activate"}
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        onClick={() => openEdit(theme)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete &quot;{theme.name}&quot;?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This theme will be permanently removed.
                              {isActive && " The site will revert to the Forest preset."}
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              onClick={() => deleteCustomTheme(theme.id)}
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
