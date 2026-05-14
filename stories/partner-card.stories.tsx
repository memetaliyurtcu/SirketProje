import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { PartnerCard } from "@/components/partner-card"
import type { Partner } from "@/lib/types"

const now = new Date()

const samplePartner: Partner = {
  id: "p1",
  name: "University of Berlin",
  description:
    "A leading research university in Germany, specialising in agricultural sciences and sustainable development.",
  logoPath: "/placeholder.svg",
  website: "https://example.com",
  country: "Germany",
  tags: ["university", "coordinator"],
  order: 1,
  status: "published",
  createdAt: now,
  updatedAt: now,
}

const partnerNoWebsite: Partner = {
  id: "p2",
  name: "AgriTech GmbH",
  description: "Austrian technology company pioneering smart irrigation systems.",
  logoPath: "/placeholder.svg",
  country: "Austria",
  tags: ["company"],
  order: 2,
  status: "published",
  createdAt: now,
  updatedAt: now,
}

const meta = {
  title: "Components/PartnerCard",
  component: PartnerCard,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "radio",
      options: ["simple", "detailed"],
    },
  },
} satisfies Meta<typeof PartnerCard>

export default meta
type Story = StoryObj<typeof meta>

export const Simple: Story = {
  args: { partner: samplePartner, variant: "simple" },
  decorators: [
    (S) => (
      <div className="w-80">
        <S />
      </div>
    ),
  ],
}

export const Detailed: Story = {
  args: { partner: samplePartner, variant: "detailed" },
  decorators: [
    (S) => (
      <div className="w-80">
        <S />
      </div>
    ),
  ],
}

export const NoWebsite: Story = {
  args: { partner: partnerNoWebsite, variant: "detailed" },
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
    <div className="grid grid-cols-3 gap-4 w-[900px]">
      {(
        [
          samplePartner,
          partnerNoWebsite,
          {
            ...samplePartner,
            id: "p3",
            name: "Research Institute Rome",
            country: "Italy",
            tags: ["research"],
          },
        ] as Partner[]
      ).map((p) => (
        <PartnerCard key={p.id} partner={p} variant="simple" />
      ))}
    </div>
  ),
}
