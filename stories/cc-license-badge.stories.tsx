import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { CCLicenseBadge, CC_VARIANTS } from "@/components/cc-license-badge"

const meta = {
  title: "Components/CCLicenseBadge",
  component: CCLicenseBadge,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "select",
      options: Object.keys(CC_VARIANTS),
    },
    size: {
      control: "radio",
      options: ["sm", "md", "lg"],
    },
    showLabel: { control: "boolean" },
  },
} satisfies Meta<typeof CCLicenseBadge>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { variant: "by", size: "md" },
}

export const WithLabel: Story = {
  args: { variant: "by-nc", size: "md", showLabel: true },
}

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-wrap gap-6 items-center">
      {(Object.keys(CC_VARIANTS) as Array<keyof typeof CC_VARIANTS>).map((v) => (
        <CCLicenseBadge key={v} variant={v} size="md" showLabel />
      ))}
    </div>
  ),
}

export const AllSizes: Story = {
  render: () => (
    <div className="flex items-center gap-6">
      <CCLicenseBadge variant="by" size="sm" showLabel />
      <CCLicenseBadge variant="by" size="md" showLabel />
      <CCLicenseBadge variant="by" size="lg" showLabel />
    </div>
  ),
}
