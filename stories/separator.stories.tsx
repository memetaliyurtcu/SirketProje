import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { Separator } from "@/components/ui/separator"

const meta = {
  title: "UI/Separator",
  component: Separator,
  parameters: { layout: "padded" },
  tags: ["autodocs"],
  argTypes: {
    orientation: {
      control: "radio",
      options: ["horizontal", "vertical"],
    },
  },
} satisfies Meta<typeof Separator>

export default meta
type Story = StoryObj<typeof meta>

export const Horizontal: Story = {
  args: { orientation: "horizontal" },
  render: () => (
    <div className="w-64">
      <p className="text-sm font-medium">Above</p>
      <Separator className="my-4" />
      <p className="text-sm text-muted-foreground">Below</p>
    </div>
  ),
}

export const Vertical: Story = {
  render: () => (
    <div className="flex h-8 items-center gap-4">
      <span className="text-sm">Home</span>
      <Separator orientation="vertical" />
      <span className="text-sm">About</span>
      <Separator orientation="vertical" />
      <span className="text-sm">Contact</span>
    </div>
  ),
}

export const InCard: Story = {
  render: () => (
    <div className="w-64 rounded-lg border p-4 space-y-3">
      <div>
        <p className="text-sm font-semibold">Profile</p>
        <p className="text-xs text-muted-foreground">Manage your account</p>
      </div>
      <Separator />
      <div>
        <p className="text-sm font-semibold">Settings</p>
        <p className="text-xs text-muted-foreground">Preferences and security</p>
      </div>
    </div>
  ),
}
