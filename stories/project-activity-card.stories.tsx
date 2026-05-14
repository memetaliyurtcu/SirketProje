import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { ProjectActivityCard } from "@/components/project-activity-card"
import type { ProjectActivity } from "@/lib/types"

const now = new Date()

const sampleActivity: ProjectActivity = {
  id: "a1",
  title: "Transnational Project Meeting â€“ Berlin",
  slug: "tpm-berlin-2024",
  category: "tpm",
  date: new Date("2024-03-15"),
  location: "Berlin, Germany",
  description:
    "First transnational project meeting to align all partners on objectives, workplan, and communication strategies.",
  coverImage: "",
  content: [],
  gallery: [],
  attachments: [],
  underDevelopment: false,
  status: "published",
  createdAt: now,
  updatedAt: now,
}

const upcomingActivity: ProjectActivity = {
  id: "a2",
  title: "Smart Farming Training Workshop",
  slug: "training-workshop-ankara",
  category: "training-workshop",
  dateTBD: true,
  location: "Ankara, Turkey",
  description:
    "Hands-on training workshop introducing smart farming technologies to local farmers and agricultural educators.",
  content: [],
  gallery: [],
  attachments: [],
  underDevelopment: false,
  status: "published",
  createdAt: now,
  updatedAt: now,
}

const meta = {
  title: "Components/ProjectActivityCard",
  component: ProjectActivityCard,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
} satisfies Meta<typeof ProjectActivityCard>

export default meta
type Story = StoryObj<typeof meta>

export const WithDate: Story = {
  args: { activity: sampleActivity },
  decorators: [
    (S) => (
      <div className="w-80">
        <S />
      </div>
    ),
  ],
}

export const DateTBD: Story = {
  args: { activity: upcomingActivity },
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
        sampleActivity,
        upcomingActivity,
        {
          ...sampleActivity,
          id: "a3",
          title: "Multiplier Event â€“ Rome",
          category: "multiplier-event",
          date: new Date("2024-11-20"),
          location: "Rome, Italy",
        },
      ].map((a) => (
        <ProjectActivityCard key={a.id} activity={a} />
      ))}
    </div>
  ),
}
