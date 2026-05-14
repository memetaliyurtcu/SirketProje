import type { ModuleManifest } from "../types"

export const adminThemesManifest: ModuleManifest = {
  id: "admin-themes",
  name: "Admin: theme palette",
  description: "Select from preset color palettes or build custom themes for the site.",
  requires: ["admin-core"],
  routes: {
    admin: ["admin/themes"],
    api: ["api/admin/themes"],
  },
  collections: ["siteSettings"],
  adminSidebar: {
    label: "themes",
    href: "/admin/themes",
    icon: "Palette",
    section: "admin-only",
    order: 125,
  },
}
