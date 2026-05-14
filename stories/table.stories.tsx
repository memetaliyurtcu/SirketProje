import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"

const meta = {
  title: "UI/Table",
  component: Table,
  parameters: { layout: "padded" },
  tags: ["autodocs"],
} satisfies Meta<typeof Table>

export default meta
type Story = StoryObj<typeof meta>

const partners = [
  { name: "University of Berlin", country: "Germany", type: "University", status: "published" },
  { name: "Tech Corp GmbH", country: "Austria", type: "Company", status: "published" },
  { name: "Research Institute", country: "Italy", type: "Research", status: "draft" },
]

export const Default: Story = {
  render: () => (
    <Table>
      <TableCaption>A list of project partners.</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Country</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {partners.map((p) => (
          <TableRow key={p.name}>
            <TableCell className="font-medium">{p.name}</TableCell>
            <TableCell>{p.country}</TableCell>
            <TableCell>{p.type}</TableCell>
            <TableCell>
              <Badge variant={p.status === "published" ? "default" : "secondary"}>{p.status}</Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={3}>Total</TableCell>
          <TableCell>{partners.length} partners</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  ),
}

export const Simple: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Title</TableHead>
          <TableHead>Date</TableHead>
          <TableHead>Views</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>Smart Farming Workshop</TableCell>
          <TableCell>2024-03-15</TableCell>
          <TableCell>142</TableCell>
        </TableRow>
        <TableRow>
          <TableCell>Project Meeting â€“ Berlin</TableCell>
          <TableCell>2024-04-02</TableCell>
          <TableCell>89</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
}
