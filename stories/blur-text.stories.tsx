import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import BlurText from "@/components/blur-text"

const meta = {
  title: "Components/BlurText",
  component: BlurText,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  argTypes: {
    animateOnScroll: { control: "boolean" },
    delay: { control: { type: "number", min: 0, max: 3, step: 0.1 } },
    duration: { control: { type: "number", min: 0.2, max: 5, step: 0.1 } },
  },
} satisfies Meta<typeof BlurText>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    text: "Advancing Smart Farming Across Europe",
    className: "text-3xl font-bold text-foreground",
    animateOnScroll: false,
  },
}

export const Subtitle: Story = {
  args: {
    text: "Connecting universities, research institutes, and industry to shape the future of agriculture.",
    className: "text-lg text-muted-foreground max-w-2xl text-center",
    animateOnScroll: false,
    delay: 0.2,
  },
}
