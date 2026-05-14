import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import SplitText from "@/components/split-text"

const meta = {
  title: "Components/SplitText",
  component: SplitText,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  argTypes: {
    splitType: {
      control: "radio",
      options: ["chars", "words", "lines"],
    },
    textAlign: {
      control: "radio",
      options: ["left", "center", "right"],
    },
  },
} satisfies Meta<typeof SplitText>

export default meta
type Story = StoryObj<typeof meta>

export const ByChars: Story = {
  args: {
    text: "Smart Farming",
    className: "text-5xl font-bold text-foreground",
    splitType: "chars",
    delay: 0,
  },
}

export const ByWords: Story = {
  args: {
    text: "Innovating Agriculture Together",
    className: "text-3xl font-semibold text-foreground",
    splitType: "words",
    delay: 0,
  },
}

export const LeftAligned: Story = {
  args: {
    text: "Project Highlights",
    className: "text-4xl font-bold text-foreground",
    splitType: "chars",
    textAlign: "left",
    delay: 0,
  },
}
