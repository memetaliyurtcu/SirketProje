import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import Counter from "@/components/counter"

const meta = {
  title: "Components/Counter",
  component: Counter,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  argTypes: {
    value: { control: { type: "number" } },
    suffix: { control: "text" },
    prefix: { control: "text" },
    duration: { control: { type: "number", min: 0.5, max: 5, step: 0.5 } },
    decimals: { control: { type: "number", min: 0, max: 2 } },
  },
} satisfies Meta<typeof Counter>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { value: 1250, className: "text-4xl font-bold text-foreground", duration: 2 },
}

export const WithSuffix: Story = {
  args: { value: 98, suffix: "%", className: "text-5xl font-bold text-primary", duration: 2 },
}

export const WithPrefix: Story = {
  args: {
    value: 42000,
    prefix: "â‚¬",
    className: "text-4xl font-bold text-foreground",
    duration: 2,
  },
}

export const StatRow: Story = {
  render: () => (
    <div className="flex gap-12">
      {[
        { value: 6, suffix: " partners", label: "Consortium" },
        { value: 3, suffix: " countries", label: "Coverage" },
        { value: 24, suffix: " months", label: "Duration" },
      ].map(({ value, suffix, label }) => (
        <div key={label} className="text-center">
          <div className="text-4xl font-bold text-primary">
            <Counter value={value} suffix={suffix} duration={2} />
          </div>
          <p className="text-sm text-muted-foreground mt-1">{label}</p>
        </div>
      ))}
    </div>
  ),
}
