import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"

const meta = {
  title: "UI/Tabs",
  component: Tabs,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  decorators: [
    (Story) => (
      <div className="w-[400px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Tabs>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Tabs defaultValue="overview">
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="analytics">Analytics</TabsTrigger>
        <TabsTrigger value="settings">Settings</TabsTrigger>
      </TabsList>
      <TabsContent value="overview" className="mt-4 text-sm text-muted-foreground">
        Overview content goes here.
      </TabsContent>
      <TabsContent value="analytics" className="mt-4 text-sm text-muted-foreground">
        Analytics charts and metrics go here.
      </TabsContent>
      <TabsContent value="settings" className="mt-4 text-sm text-muted-foreground">
        Configuration options go here.
      </TabsContent>
    </Tabs>
  ),
}

export const LocaleEditor: Story = {
  render: () => (
    <Tabs defaultValue="en">
      <TabsList>
        {["en", "de", "tr", "it"].map((locale) => (
          <TabsTrigger key={locale} value={locale}>
            {locale.toUpperCase()}
          </TabsTrigger>
        ))}
      </TabsList>
      {["en", "de", "tr", "it"].map((locale) => (
        <TabsContent key={locale} value={locale} className="mt-4">
          <input
            className="w-full rounded-md border px-3 py-2 text-sm"
            placeholder={`Enter ${locale} translationâ€¦`}
          />
        </TabsContent>
      ))}
    </Tabs>
  ),
}

export const WithDisabledTab: Story = {
  render: () => (
    <Tabs defaultValue="published">
      <TabsList>
        <TabsTrigger value="published">Published</TabsTrigger>
        <TabsTrigger value="draft">Drafts</TabsTrigger>
        <TabsTrigger value="archived" disabled>
          Archived
        </TabsTrigger>
      </TabsList>
      <TabsContent value="published" className="mt-4 text-sm text-muted-foreground">
        Published content list.
      </TabsContent>
      <TabsContent value="draft" className="mt-4 text-sm text-muted-foreground">
        Draft items list.
      </TabsContent>
    </Tabs>
  ),
}
