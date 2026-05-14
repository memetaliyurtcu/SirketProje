import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"

const meta = {
  title: "UI/Switch",
  component: Switch,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  argTypes: {
    disabled: { control: "boolean" },
    defaultChecked: { control: "boolean" },
  },
} satisfies Meta<typeof Switch>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Checked: Story = {
  args: { defaultChecked: true },
}

export const Disabled: Story = {
  args: { disabled: true },
}

export const DisabledChecked: Story = {
  args: { disabled: true, defaultChecked: true },
}

export const WithLabel: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <Switch id="maintenance" />
      <Label htmlFor="maintenance">Enable maintenance mode</Label>
    </div>
  ),
}

export const SettingsGroup: Story = {
  render: () => (
    <div className="flex flex-col gap-4 w-[280px]">
      {[
        { id: "analytics", label: "Analytics tracking", defaultChecked: true },
        { id: "rich-text", label: "Rich-text editor", defaultChecked: true },
        { id: "page-builder", label: "Visual page builder", defaultChecked: false },
        { id: "audit", label: "Audit log", defaultChecked: false },
      ].map(({ id, label, defaultChecked }) => (
        <div key={id} className="flex items-center justify-between">
          <Label htmlFor={id}>{label}</Label>
          <Switch id={id} defaultChecked={defaultChecked} />
        </div>
      ))}
    </div>
  ),
}
