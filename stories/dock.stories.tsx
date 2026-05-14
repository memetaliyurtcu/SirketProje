import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { Dock, DockIcon } from "@/components/ui/dock"
import { Home, Search, Bell, Settings, User, FileText } from "lucide-react"

const meta = {
  title: "UI/Dock",
  component: Dock,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  argTypes: {
    iconSize: { control: { type: "number", min: 24, max: 80, step: 4 } },
    iconMagnification: { control: { type: "number", min: 40, max: 120, step: 4 } },
  },
} satisfies Meta<typeof Dock>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Dock>
      <DockIcon tooltip="Home">
        <Home className="w-5 h-5" />
      </DockIcon>
      <DockIcon tooltip="Search">
        <Search className="w-5 h-5" />
      </DockIcon>
      <DockIcon tooltip="Documents">
        <FileText className="w-5 h-5" />
      </DockIcon>
      <DockIcon tooltip="Notifications">
        <Bell className="w-5 h-5" />
      </DockIcon>
      <DockIcon tooltip="Profile">
        <User className="w-5 h-5" />
      </DockIcon>
      <DockIcon tooltip="Settings">
        <Settings className="w-5 h-5" />
      </DockIcon>
    </Dock>
  ),
}

export const CustomSize: Story = {
  render: () => (
    <Dock iconSize={48} iconMagnification={72} iconDistance={120}>
      <DockIcon tooltip="Home">
        <Home className="w-6 h-6" />
      </DockIcon>
      <DockIcon tooltip="Search">
        <Search className="w-6 h-6" />
      </DockIcon>
      <DockIcon tooltip="Settings">
        <Settings className="w-6 h-6" />
      </DockIcon>
    </Dock>
  ),
}
