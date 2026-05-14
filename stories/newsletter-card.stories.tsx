import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { NewsletterCard } from "@/components/newsletter-card"

const labels = {
  title: "Newsletter",
  issue: "Issue",
  open: "Open",
  preview: "Preview",
  previewTitle: "Preview Issue",
  openInNewTab: "Open in new tab",
  loadingPreview: "Loadingâ€¦",
  notAvailable: "Not yet available",
}

const meta = {
  title: "Components/NewsletterCard",
  component: NewsletterCard,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
} satisfies Meta<typeof NewsletterCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    issueNumber: 1,
    currentLocale: "en",
    availableLangs: ["en", "de", "it"],
    labels,
  },
  decorators: [
    (S) => (
      <div className="w-72">
        <S />
      </div>
    ),
  ],
}

export const AllLanguages: Story = {
  args: {
    issueNumber: 2,
    currentLocale: "de",
    availableLangs: ["en", "de", "it", "tr"],
    labels,
  },
  decorators: [
    (S) => (
      <div className="w-72">
        <S />
      </div>
    ),
  ],
}

export const Grid: Story = {
  render: () => (
    <div className="grid grid-cols-2 gap-4 w-[600px]">
      {[1, 2, 3, 4].map((n) => (
        <NewsletterCard
          key={n}
          issueNumber={n}
          currentLocale="en"
          availableLangs={["en", "de", "it"]}
          labels={labels}
        />
      ))}
    </div>
  ),
}
