import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import SectionHeader from "@/components/section-header"

const meta = {
  title: "Components/SectionHeader",
  component: SectionHeader,
  parameters: { layout: "padded" },
  tags: ["autodocs"],
  argTypes: {
    centered: { control: "boolean" },
  },
} satisfies Meta<typeof SectionHeader>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    title: "Our Project Partners",
    subtitle: "Meet the institutions driving innovation in smart farming across Europe.",
  },
}

export const WithoutSubtitle: Story = {
  args: { title: "Project Activities" },
}

export const LeftAligned: Story = {
  args: {
    title: "Recent Publications",
    subtitle: "Browse the latest research outputs from our consortium.",
    centered: false,
  },
}
