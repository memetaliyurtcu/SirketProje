# Branding assets

Drop your project's branding here. The components in this template
reference the following filenames — keep them or update the references
in `components/{header,project-logo,project-activity-card,...}.tsx` and
`config/featured-activities.ts`.

| File | Used by | Notes |
|---|---|---|
| `logo.png` | hero, our-project page | Full logo, ~600×600 transparent PNG |
| `logo-transparent.png` | header, watermark overlays | Transparent; works on dark + light |
| `partner-placeholder.svg` | partner cards | Fallback while logos load |

Anything else you add (e.g. favicon swap, OG image) goes in
`public/` directly or under a sub-folder by category.

For per-locale "Co-funded by the EU" badges, drop them under
`public/EU/<locale>/horizontal/` and add the locale code to
`EU_AVAILABLE_LOCALES` in `components/funding-logos.tsx`.
