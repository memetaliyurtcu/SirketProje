import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { AutoSaveIndicator } from "@/components/auto-save-indicator"

const meta = {
  title: "Components/AutoSaveIndicator",
  component: AutoSaveIndicator,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  argTypes: {
    state: {
      control: "select",
      options: ["idle", "pending", "saving", "saved", "error"],
    },
  },
} satisfies Meta<typeof AutoSaveIndicator>

export default meta
type Story = StoryObj<typeof meta>

export const Idle: Story = {
  args: { state: "idle", lastSavedAt: null },
}

export const Pending: Story = {
  args: { state: "pending", lastSavedAt: null },
}

export const Saving: Story = {
  args: { state: "saving", lastSavedAt: null },
}

export const Saved: Story = {
  args: { state: "saved", lastSavedAt: new Date() },
}

export const Error: Story = {
  args: { state: "error", lastSavedAt: null },
}

export const AllStates: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      {(["pending", "saving", "saved", "error"] as const).map((state) => (
        <div key={state} className="flex items-center gap-4">
          <span className="text-xs text-muted-foreground w-16">{state}</span>
          <AutoSaveIndicator state={state} lastSavedAt={state === "saved" ? new Date() : null} />
        </div>
      ))}
    </div>
  ),
}
