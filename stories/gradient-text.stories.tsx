import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { GradientText } from "@/components/react-bits/gradient-text"

const meta = {
  title: "ReactBits/GradientText",
  component: GradientText,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  argTypes: {
    animationSpeed: { control: { type: "number", min: 1, max: 20 } },
    showBorder: { control: "boolean" },
  },
} satisfies Meta<typeof GradientText>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    children: "Smart Farming",
    className: "text-4xl font-bold",
    animationSpeed: 8,
  },
}

export const WithBorder: Story = {
  args: {
    children: "Innovate",
    className: "text-4xl font-bold px-6 py-2",
    showBorder: true,
    animationSpeed: 6,
  },
}

export const CustomColors: Story = {
  args: {
    children: "Erasmus+",
    className: "text-5xl font-extrabold",
    colors: ["#22c55e", "#3b82f6", "#22c55e"],
    animationSpeed: 5,
  },
}

export const Headline: Story = {
  render: () => (
    <h1 className="text-4xl font-bold text-center">
      Welcome to{" "}
      <GradientText
        colors={["#22c55e", "#3b82f6", "#22c55e"]}
        animationSpeed={6}
        className="text-4xl"
      >
        PreUNEC
      </GradientText>
    </h1>
  ),
}
