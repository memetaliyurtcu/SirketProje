import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import DownloadButton from "@/components/download-button"

const meta = {
  title: "Components/DownloadButton",
  component: DownloadButton,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "select",
      options: ["default", "outline", "secondary", "ghost"],
    },
    size: {
      control: "select",
      options: ["default", "sm", "lg", "icon"],
    },
  },
} satisfies Meta<typeof DownloadButton>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    downloadId: "sample-id",
    fileName: "project-report.pdf",
    children: "Download Report",
  },
}

export const Outline: Story = {
  args: {
    downloadId: "sample-id",
    fileName: "deliverable-1.pdf",
    variant: "outline",
    children: "Download PDF",
  },
}

export const Small: Story = {
  args: {
    downloadId: "sample-id",
    fileName: "factsheet.pdf",
    size: "sm",
    children: "Download",
  },
}

export const AllSizes: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      {(["sm", "default", "lg"] as const).map((size) => (
        <DownloadButton
          key={size}
          downloadId="demo"
          fileName={`file-${size}.pdf`}
          size={size}
          variant="outline"
        >
          {size}
        </DownloadButton>
      ))}
    </div>
  ),
}
