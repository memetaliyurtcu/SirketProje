import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { ShinyText } from "@/components/react-bits/shiny-text"

const meta = {
  title: "ReactBits/ShinyText",
  component: ShinyText,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  argTypes: {
    disabled: { control: "boolean" },
    speed: { control: { type: "number", min: 1, max: 15 } },
  },
} satisfies Meta<typeof ShinyText>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    text: "Powered by innovation and collaboration",
    speed: 5,
  },
}

export const Slow: Story = {
  args: {
    text: "A slow, gentle shimmer effect on this text",
    speed: 10,
  },
}

export const Disabled: Story = {
  args: {
    text: "No animation â€” static text",
    disabled: true,
  },
}

export const InSubtitle: Story = {
  render: () => (
    <div className="text-center space-y-2">
      <h2 className="text-3xl font-bold text-foreground">Under Maintenance</h2>
      <ShinyText
        text="We are updating the site to bring you a better experience."
        speed={4}
        className="text-muted-foreground text-lg"
      />
    </div>
  ),
}
