import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { SocialShare } from "@/components/social-share"

const meta = {
  title: "Components/SocialShare",
  component: SocialShare,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
} satisfies Meta<typeof SocialShare>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    url: "https://example.com/events/my-event",
    title: "My Awesome Event",
    description: "Join us for an exciting event about smart farming.",
  },
}

export const Horizontal: Story = {
  args: {
    url: "https://example.com/events/my-event",
    title: "My Awesome Event",
    className: "justify-center gap-4",
  },
}
