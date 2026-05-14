import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { useState } from "react"
import {
  LocalizedTextField,
  LocalizedStatusDots,
  type LocaleOption,
  type LocalizedValue,
} from "@/components/admin/localized-text-field"

const locales: LocaleOption[] = [
  { code: "en", label: "English", flag: "ðŸ‡¬ðŸ‡§" },
  { code: "de", label: "Deutsch", flag: "ðŸ‡©ðŸ‡ª" },
  { code: "it", label: "Italiano", flag: "ðŸ‡®ðŸ‡¹" },
  { code: "tr", label: "TÃ¼rkÃ§e", flag: "ðŸ‡¹ðŸ‡·" },
]

const meta = {
  title: "Admin/LocalizedTextField",
  component: LocalizedTextField,
  parameters: { layout: "padded" },
  tags: ["autodocs"],
} satisfies Meta<typeof LocalizedTextField>

export default meta
type Story = StoryObj<typeof meta>

function Controlled({
  singleLine = false,
  label = "Title",
}: {
  singleLine?: boolean
  label?: string
}) {
  const [value, setValue] = useState<LocalizedValue>({
    en: "Smart Farming Project",
    de: "",
    it: "",
    tr: "",
  })
  return (
    <LocalizedTextField
      label={label}
      locales={locales}
      value={value}
      onChange={setValue}
      singleLine={singleLine}
    />
  )
}

export const MultiLine: Story = {
  render: () => (
    <div className="max-w-xl">
      <Controlled label="Description" />
    </div>
  ),
}

export const SingleLine: Story = {
  render: () => (
    <div className="max-w-xl">
      <Controlled singleLine label="Title" />
    </div>
  ),
}

export const AllComplete: Story = {
  render: () => {
    const [value, setValue] = useState<LocalizedValue>({
      en: "Smart Farming in Rural Europe",
      de: "Smart Farming im lÃ¤ndlichen Europa",
      it: "Agricoltura intelligente nell'Europa rurale",
      tr: "KÄ±rsal Avrupa'da AkÄ±llÄ± TarÄ±m",
    })
    return (
      <div className="max-w-xl">
        <LocalizedTextField
          label="Title (all complete)"
          locales={locales}
          value={value}
          onChange={setValue}
          singleLine
        />
      </div>
    )
  },
}

export const StatusDots: Story = {
  render: () => (
    <div className="space-y-3">
      {[
        { en: "", de: "", it: "", tr: "" },
        { en: "Hello", de: "", it: "", tr: "" },
        { en: "Hello World", de: "Hallo Welt", it: "Ciao mondo", tr: "Merhaba dÃ¼nya" },
      ].map((value, i) => (
        <div key={i} className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground w-16">Row {i + 1}</span>
          <LocalizedStatusDots value={value} locales={locales} />
        </div>
      ))}
    </div>
  ),
}
