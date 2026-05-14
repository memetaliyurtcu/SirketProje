export interface CustomTheme {
  id: string
  name: string
  description?: string
  light: Record<string, string>
  dark: Record<string, string>
  createdAt?: string
}

export interface PresetPalette {
  id: string
  name: string
  description: string
  /** 4 representative swatches [primary, accent, background, secondary] */
  swatches: [string, string, string, string]
}

export const PRESET_PALETTES: PresetPalette[] = [
  {
    id: "forest",
    name: "Forest",
    description: "Green-led with blue accent. The default Erasmus+ nature palette.",
    swatches: ["#4a9e30", "#0049ad", "#f5fcee", "#d8f4b8"],
  },
  {
    id: "ocean",
    name: "Ocean",
    description: "Deep blue with teal accent. Clean and professional.",
    swatches: ["#1a6fd8", "#1aa89e", "#eaf4ff", "#d0e8ff"],
  },
  {
    id: "sunset",
    name: "Sunset",
    description: "Warm orange with amber accent. Energetic and inviting.",
    swatches: ["#d4600a", "#d4a80a", "#fff8f2", "#fce8d4"],
  },
  {
    id: "violet",
    name: "Violet",
    description: "Rich purple with indigo accent. Creative and bold.",
    swatches: ["#7c28d8", "#3344d8", "#faf0ff", "#e8d4f8"],
  },
  {
    id: "slate",
    name: "Slate",
    description: "Steel blue neutral. Minimal and corporate.",
    swatches: ["#3a5a8c", "#2878a8", "#f2f5fa", "#d8e4f4"],
  },
  {
    id: "rose",
    name: "Rose",
    description: "Rose pink with warm orange accent. Vibrant and modern.",
    swatches: ["#d42848", "#d46028", "#fff5f8", "#fcd0d8"],
  },
]

/** Hex luminance (0–1). Used to pick a legible foreground. */
export function hexLuminance(hex: string): number {
  const c = hex.replace("#", "")
  const r = parseInt(c.slice(0, 2), 16) / 255
  const g = parseInt(c.slice(2, 4), 16) / 255
  const b = parseInt(c.slice(4, 6), 16) / 255
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function fg(hex: string) {
  return hexLuminance(hex) > 0.45 ? "#111111" : "#ffffff"
}

/** Generate a full 30-token palette from two hex colors. */
export function generateTokensFromHex(
  primary: string,
  accent: string
): { light: Record<string, string>; dark: Record<string, string> } {
  const pfg = fg(primary)
  const afg = fg(accent)

  const light: Record<string, string> = {
    "--background": `color-mix(in oklch, ${primary} 4%, white)`,
    "--foreground": `color-mix(in oklch, ${primary} 22%, #111111)`,
    "--card": `color-mix(in oklch, ${primary} 2%, white)`,
    "--card-foreground": `color-mix(in oklch, ${primary} 22%, #111111)`,
    "--popover": `color-mix(in oklch, ${primary} 4%, white)`,
    "--popover-foreground": `color-mix(in oklch, ${primary} 22%, #111111)`,
    "--primary": primary,
    "--primary-foreground": pfg,
    "--secondary": `color-mix(in oklch, ${primary} 12%, white)`,
    "--secondary-foreground": `color-mix(in oklch, ${primary} 50%, #222222)`,
    "--accent": accent,
    "--accent-foreground": afg,
    "--muted": `color-mix(in oklch, ${primary} 8%, #f5f5f5)`,
    "--muted-foreground": `color-mix(in oklch, ${primary} 35%, #555555)`,
    "--destructive": "#dc2626",
    "--destructive-foreground": "#ffffff",
    "--border": `color-mix(in oklch, ${primary} 16%, #e5e5e5)`,
    "--input": `color-mix(in oklch, ${primary} 16%, #e5e5e5)`,
    "--ring": primary,
    "--chart-1": primary,
    "--chart-2": accent,
    "--chart-3": `color-mix(in oklch, ${primary} 70%, ${accent})`,
    "--chart-4": `color-mix(in oklch, ${primary} 40%, ${accent})`,
    "--chart-5": `color-mix(in oklch, ${accent} 70%, white)`,
    "--sidebar": `color-mix(in oklch, ${primary} 2%, white)`,
    "--sidebar-foreground": `color-mix(in oklch, ${primary} 22%, #111111)`,
    "--sidebar-primary": primary,
    "--sidebar-primary-foreground": pfg,
    "--sidebar-accent": `color-mix(in oklch, ${primary} 12%, white)`,
    "--sidebar-accent-foreground": `color-mix(in oklch, ${primary} 50%, #222222)`,
    "--sidebar-border": `color-mix(in oklch, ${primary} 16%, #e5e5e5)`,
    "--sidebar-ring": primary,
    "--brand-green": primary,
    "--brand-blue": accent,
    "--brand-green-soft": `color-mix(in oklch, ${primary} 12%, white)`,
    "--brand-blue-soft": `color-mix(in oklch, ${accent} 12%, white)`,
  }

  const dark: Record<string, string> = {
    "--background": `color-mix(in oklch, ${primary} 10%, #0d0d0d)`,
    "--foreground": `color-mix(in oklch, ${primary} 8%, #f0f0f0)`,
    "--card": `color-mix(in oklch, ${primary} 14%, #111111)`,
    "--card-foreground": `color-mix(in oklch, ${primary} 8%, #f0f0f0)`,
    "--popover": `color-mix(in oklch, ${primary} 12%, #0d0d0d)`,
    "--popover-foreground": `color-mix(in oklch, ${primary} 8%, #f0f0f0)`,
    "--primary": `color-mix(in oklch, ${primary} 80%, white)`,
    "--primary-foreground": `color-mix(in oklch, ${primary} 10%, #0d0d0d)`,
    "--secondary": `color-mix(in oklch, ${primary} 20%, #1a1a1a)`,
    "--secondary-foreground": `color-mix(in oklch, ${primary} 8%, #e8e8e8)`,
    "--accent": `color-mix(in oklch, ${accent} 80%, white)`,
    "--accent-foreground": `color-mix(in oklch, ${accent} 10%, #0d0d0d)`,
    "--muted": `color-mix(in oklch, ${primary} 16%, #181818)`,
    "--muted-foreground": `color-mix(in oklch, ${primary} 20%, #888888)`,
    "--destructive": "#ef4444",
    "--destructive-foreground": "#ffffff",
    "--border": `color-mix(in oklch, ${primary} 20%, #2a2a2a)`,
    "--input": `color-mix(in oklch, ${primary} 20%, #2a2a2a)`,
    "--ring": `color-mix(in oklch, ${primary} 80%, white)`,
    "--chart-1": `color-mix(in oklch, ${primary} 80%, white)`,
    "--chart-2": `color-mix(in oklch, ${accent} 80%, white)`,
    "--chart-3": `color-mix(in oklch, ${primary} 60%, ${accent})`,
    "--chart-4": `color-mix(in oklch, ${primary} 50%, white)`,
    "--chart-5": `color-mix(in oklch, ${accent} 60%, white)`,
    "--sidebar": `color-mix(in oklch, ${primary} 12%, #0d0d0d)`,
    "--sidebar-foreground": `color-mix(in oklch, ${primary} 8%, #f0f0f0)`,
    "--sidebar-primary": `color-mix(in oklch, ${primary} 80%, white)`,
    "--sidebar-primary-foreground": `color-mix(in oklch, ${primary} 10%, #0d0d0d)`,
    "--sidebar-accent": `color-mix(in oklch, ${primary} 20%, #1a1a1a)`,
    "--sidebar-accent-foreground": `color-mix(in oklch, ${primary} 8%, #e8e8e8)`,
    "--sidebar-border": `color-mix(in oklch, ${primary} 20%, #2a2a2a)`,
    "--sidebar-ring": `color-mix(in oklch, ${primary} 80%, white)`,
    "--brand-green": `color-mix(in oklch, ${primary} 80%, white)`,
    "--brand-blue": `color-mix(in oklch, ${accent} 80%, white)`,
    "--brand-green-soft": `color-mix(in oklch, ${primary} 20%, #1a1a1a)`,
    "--brand-blue-soft": `color-mix(in oklch, ${accent} 20%, #1a1a1a)`,
  }

  return { light, dark }
}

/** Build a <style> tag content string for injecting a custom theme globally. */
export function buildCustomThemeCSS(theme: CustomTheme): string {
  const toVars = (tokens: Record<string, string>) =>
    Object.entries(tokens)
      .map(([k, v]) => `  ${k}: ${v};`)
      .join("\n")

  return `:root {\n${toVars(theme.light)}\n}\n.dark {\n${toVars(theme.dark)}\n}`
}
