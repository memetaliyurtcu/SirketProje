import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { UnderDevelopmentBadge } from "@/components/wip/under-development-badge"

const meta = {
  title: "Components/UnderDevelopmentBadge",
  component: UnderDevelopmentBadge,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "select",
      options: ["default", "secondary", "outline", "destructive"],
    },
    size: {
      control: "radio",
      options: ["sm", "md"],
    },
    withIcon: { control: "boolean" },
  },
} satisfies Meta<typeof UnderDevelopmentBadge>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { label: "Under Development" },
}

export const WithIcon: Story = {
  args: { label: "Work in Progress", withIcon: true },
}

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-wrap gap-3">
      <UnderDevelopmentBadge label="default" variant="default" />
      <UnderDevelopmentBadge label="secondary" variant="secondary" />
      <UnderDevelopmentBadge label="outline" variant="outline" />
      <UnderDevelopmentBadge label="destructive" variant="destructive" />
    </div>
  ),
}

export const BothSizes: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <UnderDevelopmentBadge label="Small" size="sm" withIcon />
      <UnderDevelopmentBadge label="Medium" size="md" withIcon />
    </div>
  ),
}
