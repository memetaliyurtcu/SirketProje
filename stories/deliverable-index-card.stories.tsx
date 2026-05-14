import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { DeliverableIndexCard } from "@/components/deliverables/deliverable-index-card"

const meta = {
  title: "Components/DeliverableIndexCard",
  component: DeliverableIndexCard,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
} satisfies Meta<typeof DeliverableIndexCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    title: "Smart Farming E-Learning Module",
    description:
      "An interactive digital module covering precision agriculture techniques for vocational educators.",
    iconName: "BookOpen",
    images: [],
    deliverablesHref: "#deliverables",
    projectActivityHref: "/project-activity/elearning-module",
    seeInDeliverablesLabel: "See in Deliverables",
    viewDetailsLabel: "View Details",
  },
  decorators: [
    (S) => (
      <div className="w-80">
        <S />
      </div>
    ),
  ],
}

export const WorkInProgress: Story = {
  args: {
    title: "Mobile Training App",
    description: "A cross-platform app for field-based training on smart irrigation.",
    iconName: "Smartphone",
    images: [],
    deliverablesHref: "#deliverables",
    projectActivityHref: "/project-activity/mobile-app",
    isWip: true,
    wipLabel: "Under Development",
    seeInDeliverablesLabel: "See in Deliverables",
    viewDetailsLabel: "View Details",
  },
  decorators: [
    (S) => (
      <div className="w-80">
        <S />
      </div>
    ),
  ],
}

export const Grid: Story = {
  render: () => (
    <div className="grid grid-cols-3 gap-4 w-[960px]">
      {[
        { iconName: "BookOpen", title: "E-Learning Module", isWip: false },
        { iconName: "Smartphone", title: "Mobile App", isWip: true },
        { iconName: "Video", title: "Tutorial Videos", isWip: false },
      ].map(({ iconName, title, isWip }) => (
        <DeliverableIndexCard
          key={title}
          title={title}
          description="Description of this deliverable and its objectives."
          iconName={iconName}
          images={[]}
          deliverablesHref="#deliverables"
          projectActivityHref="/project-activity/item"
          isWip={isWip}
          seeInDeliverablesLabel="See in Deliverables"
          viewDetailsLabel="View Details"
        />
      ))}
    </div>
  ),
}
