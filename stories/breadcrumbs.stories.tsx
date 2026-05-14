import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { Breadcrumbs } from "@/components/breadcrumbs"

const meta = {
  title: "Components/Breadcrumbs",
  component: Breadcrumbs,
  parameters: { layout: "padded" },
  tags: ["autodocs"],
  args: {
    showHome: true,
    homeHref: "/",
  },
} satisfies Meta<typeof Breadcrumbs>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    items: [
      { label: "Events", href: "/events" },
      { label: "Annual Conference 2024", href: "/events/conference-2024" },
    ],
  },
}

export const SingleLevel: Story = {
  args: {
    items: [{ label: "Publications", href: "/publications" }],
  },
}

export const NoHome: Story = {
  args: {
    showHome: false,
    items: [
      { label: "Admin", href: "/admin" },
      { label: "Events", href: "/admin/events" },
      { label: "Edit Event", href: "/admin/events/abc123" },
    ],
  },
}
