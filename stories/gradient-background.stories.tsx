import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import GradientBackground from "@/components/gradient-background"

const meta = {
  title: "Components/GradientBackground",
  component: GradientBackground,
  parameters: { layout: "fullscreen" },
  tags: ["autodocs"],
  argTypes: {
    animate: { control: "boolean" },
    blur: { control: { type: "number", min: 20, max: 200, step: 10 } },
    speed: { control: { type: "number", min: 5, max: 60, step: 5 } },
  },
} satisfies Meta<typeof GradientBackground>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <div className="relative h-64 w-full overflow-hidden bg-background">
      <GradientBackground />
      <div className="relative z-10 flex h-full items-center justify-center">
        <p className="text-2xl font-bold text-foreground">Content over gradient</p>
      </div>
    </div>
  ),
}

export const CustomColors: Story = {
  render: () => (
    <div className="relative h-64 w-full overflow-hidden bg-background">
      <GradientBackground colors={["#3b82f6", "#8b5cf6", "#ec4899"]} blur={80} animate={false} />
      <div className="relative z-10 flex h-full items-center justify-center">
        <p className="text-2xl font-bold text-foreground">Blue / Purple / Pink</p>
      </div>
    </div>
  ),
}

export const Subtle: Story = {
  render: () => (
    <div className="relative h-64 w-full overflow-hidden bg-background">
      <GradientBackground colors={["#d1fae5", "#a7f3d0"]} blur={150} animate={false} />
      <div className="relative z-10 flex h-full items-center justify-center">
        <p className="text-xl font-semibold text-foreground">Subtle green tint</p>
      </div>
    </div>
  ),
}
