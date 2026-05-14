import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { ThemeComponentPreview } from "@/components/admin/theme-component-preview"

const blueTokens = {
  "--primary": "#2563eb",
  "--primary-foreground": "#ffffff",
  "--secondary": "#e2e8f0",
  "--secondary-foreground": "#1e293b",
  "--accent": "#16a34a",
  "--accent-foreground": "#ffffff",
  "--muted": "#f1f5f9",
  "--muted-foreground": "#64748b",
  "--background": "#ffffff",
  "--foreground": "#0f172a",
  "--card": "#ffffff",
  "--card-foreground": "#0f172a",
  "--border": "#e2e8f0",
  "--input": "#e2e8f0",
}

const purpleTokens = {
  "--primary": "#7c3aed",
  "--primary-foreground": "#ffffff",
  "--secondary": "#ede9fe",
  "--secondary-foreground": "#1e1b4b",
  "--accent": "#db2777",
  "--accent-foreground": "#ffffff",
  "--muted": "#f5f3ff",
  "--muted-foreground": "#6d28d9",
  "--background": "#ffffff",
  "--foreground": "#0f172a",
  "--card": "#ffffff",
  "--card-foreground": "#0f172a",
  "--border": "#e2e8f0",
  "--input": "#e2e8f0",
}

const meta = {
  title: "Admin/ThemeComponentPreview",
  component: ThemeComponentPreview,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
} satisfies Meta<typeof ThemeComponentPreview>

export default meta
type Story = StoryObj<typeof meta>

export const BlueTheme: Story = {
  args: { tokens: blueTokens, label: "Blue primary" },
  decorators: [
    (S) => (
      <div className="w-64">
        <S />
      </div>
    ),
  ],
}

export const PurpleTheme: Story = {
  args: { tokens: purpleTokens, label: "Purple primary" },
  decorators: [
    (S) => (
      <div className="w-64">
        <S />
      </div>
    ),
  ],
}

export const SideBySide: Story = {
  render: () => (
    <div className="flex gap-6">
      <ThemeComponentPreview tokens={blueTokens} label="Blue" />
      <ThemeComponentPreview tokens={purpleTokens} label="Purple" />
    </div>
  ),
}
