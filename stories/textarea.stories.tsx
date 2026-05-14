import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"

const meta = {
  title: "UI/Textarea",
  component: Textarea,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  argTypes: {
    disabled: { control: "boolean" },
    placeholder: { control: "text" },
    rows: { control: { type: "number", min: 2, max: 20 } },
  },
} satisfies Meta<typeof Textarea>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { placeholder: "Type your message hereâ€¦" },
  decorators: [
    (S) => (
      <div className="w-96">
        <S />
      </div>
    ),
  ],
}

export const WithLabel: Story = {
  render: () => (
    <div className="grid w-96 gap-1.5">
      <Label htmlFor="description">Description</Label>
      <Textarea id="description" placeholder="Enter a description for this item." rows={4} />
    </div>
  ),
}

export const Disabled: Story = {
  args: { disabled: true, value: "This field is disabled", readOnly: true },
  decorators: [
    (S) => (
      <div className="w-96">
        <S />
      </div>
    ),
  ],
}

export const WithContent: Story = {
  args: {
    defaultValue:
      "This is some pre-filled content.\nIt spans multiple lines.\n\nParagraph two here.",
    rows: 6,
  },
  decorators: [
    (S) => (
      <div className="w-96">
        <S />
      </div>
    ),
  ],
}
