import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { PageHeader } from "@/components/page-header"

const meta = {
  title: "Components/PageHeader",
  component: PageHeader,
  parameters: { layout: "fullscreen" },
  tags: ["autodocs"],
} satisfies Meta<typeof PageHeader>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    title: "Project Activities",
    description: "Explore all activities carried out within the Smart Farming Erasmus+ project.",
    badgeText: "Erasmus+",
  },
}

export const WithBackLink: Story = {
  args: {
    title: "Annual Conference 2024",
    description: "Berlin, Germany â€” June 14â€“16, 2024",
    backLinkHref: "/events",
    backLinkText: "â† Back to Events",
  },
}

export const Minimal: Story = {
  args: {
    title: "Downloads",
    description: "Access all project deliverables, reports, and educational materials.",
  },
}
