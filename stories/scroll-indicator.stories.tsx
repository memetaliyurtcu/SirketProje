import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import ScrollIndicator from "@/components/scroll-indicator"

const meta = {
  title: "Components/ScrollIndicator",
  component: ScrollIndicator,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
} satisfies Meta<typeof ScrollIndicator>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <div className="relative h-48 w-full bg-muted rounded-lg flex items-end justify-center pb-8">
      <p className="absolute top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
        Hero section content
      </p>
      <ScrollIndicator />
    </div>
  ),
}
