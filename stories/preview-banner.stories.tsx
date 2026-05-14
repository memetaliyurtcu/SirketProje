import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { PreviewBanner } from "@/components/preview-banner"

const meta = {
  title: "Components/PreviewBanner",
  component: PreviewBanner,
  parameters: { layout: "fullscreen" },
  tags: ["autodocs"],
} satisfies Meta<typeof PreviewBanner>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { currentPath: "/events/annual-conference-2024" },
}

export const NoPath: Story = {
  args: {},
}

export const InContext: Story = {
  render: () => (
    <div>
      <PreviewBanner currentPath="/publications" />
      <div className="p-8">
        <h1 className="text-2xl font-bold">Publications</h1>
        <p className="text-muted-foreground mt-2">
          You are currently viewing draft content in preview mode.
        </p>
      </div>
    </div>
  ),
}
