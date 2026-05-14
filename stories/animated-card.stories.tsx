import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import AnimatedCard from "@/components/animated-card"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const meta = {
  title: "Components/AnimatedCard",
  component: AnimatedCard,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  argTypes: {
    enableGlow: { control: "boolean" },
    glowColor: { control: "color" },
  },
} satisfies Meta<typeof AnimatedCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <AnimatedCard className="w-72">
      <Card>
        <CardHeader>
          <CardTitle>Project Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Hover to see the subtle lift animation.</p>
        </CardContent>
      </Card>
    </AnimatedCard>
  ),
}

export const WithGlow: Story = {
  render: () => (
    <AnimatedCard enableGlow glowColor="rgba(34, 197, 94, 0.2)" className="w-72">
      <Card>
        <CardHeader>
          <CardTitle>Glow Effect</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            This card has a green glow effect on hover.
          </p>
        </CardContent>
      </Card>
    </AnimatedCard>
  ),
}

export const Multiple: Story = {
  render: () => (
    <div className="grid grid-cols-3 gap-4 w-[700px]">
      {["Activity A", "Activity B", "Activity C"].map((title) => (
        <AnimatedCard key={title}>
          <Card>
            <CardContent className="pt-6">
              <p className="font-semibold text-sm">{title}</p>
              <p className="text-xs text-muted-foreground mt-1">Smart Farming Â· Berlin</p>
            </CardContent>
          </Card>
        </AnimatedCard>
      ))}
    </div>
  ),
}
