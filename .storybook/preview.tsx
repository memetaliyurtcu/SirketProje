import type { Preview } from "@storybook/react"
import { NextIntlClientProvider } from "next-intl"
import "../app/globals.css"
import messages from "../messages/en.json"

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    nextjs: {
      appDirectory: true,
    },
  },
  decorators: [
    (Story) => (
      <NextIntlClientProvider locale="en" messages={messages}>
        <div className="min-h-screen bg-background text-foreground p-8">
          <Story />
        </div>
      </NextIntlClientProvider>
    ),
  ],
}

export default preview
