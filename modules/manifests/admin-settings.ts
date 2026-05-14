import type { ModuleManifest } from "../types";

export const adminSettingsManifest: ModuleManifest = {
  id: "admin-settings",
  name: "Admin: site settings",
  description: "Branding, contact info, project metadata, social links, maintenance toggle.",
  requires: ["admin-core"],
  routes: {
    admin: ["admin/settings", "admin/maintenance"],
    api: ["api/admin/settings"],
  },
  collections: ["siteSettings"],
  adminSidebar: { label: "settings", href: "/admin/settings", icon: "Settings", section: "admin-only", order: 120 },
};
