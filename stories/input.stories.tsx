import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const meta = {
  title: "UI/Input",
  component: Input,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  decorators: [
    (Story) => (
      <div className="w-[320px]">
        <Story />
      </div>
    ),
  ],
  argTypes: {
    type: {
      control: "select",
      options: ["text", "email", "password", "number", "search", "url"],
    },
    disabled: { control: "boolean" },
  },
} satisfies Meta<typeof Input>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { placeholder: "Enter textâ€¦" },
}

export const WithLabel: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      <Label htmlFor="email">Email address</Label>
      <Input id="email" type="email" placeholder="you@example.com" />
    </div>
  ),
}

export const Password: Story = {
  args: { type: "password", placeholder: "Enter password" },
}

export const Disabled: Story = {
  args: { disabled: true, placeholder: "Disabled input", value: "Read-only value" },
}

export const Invalid: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      <Label htmlFor="invalid">Email address</Label>
      <Input id="invalid" type="email" aria-invalid placeholder="you@example.com" />
      <p className="text-sm text-destructive">Please enter a valid email address.</p>
    </div>
  ),
}

export const Search: Story = {
  args: { type: "search", placeholder: "Search contentâ€¦" },
}
