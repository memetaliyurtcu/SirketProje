import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import FadeContent from "@/components/fade-content"
import { Card, CardContent } from "@/components/ui/card"

const meta = {
  title: "Components/FadeContent",
  component: FadeContent,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  argTypes: {
    direction: {
      control: "select",
      options: ["up", "down", "left", "right", "none"],
    },
    blur: { control: "boolean" },
    delay: { control: { type: "number", min: 0, max: 2, step: 0.1 } },
  },
} satisfies Meta<typeof FadeContent>

export default meta
type Story = StoryObj<typeof meta>

export const FadeUp: Story = {
  args: { direction: "up", delay: 0 },
  render: (args) => (
    <FadeContent {...args}>
      <Card className="w-64">
        <CardContent className="pt-6">
          <p className="font-semibold">Fade Up</p>
          <p className="text-sm text-muted-foreground">This content fades in from below.</p>
        </CardContent>
      </Card>
    </FadeContent>
  ),
}

export const FadeLeft: Story = {
  args: { direction: "left", delay: 0 },
  render: (args) => (
    <FadeContent {...args}>
      <p className="text-lg font-medium">Sliding in from the right</p>
    </FadeContent>
  ),
}

export const WithBlur: Story = {
  args: { direction: "up", blur: true, delay: 0 },
  render: (args) => (
    <FadeContent {...args}>
      <p className="text-lg font-medium">Fades in with a blur effect</p>
    </FadeContent>
  ),
}
