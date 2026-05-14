import type { ModuleManifest } from "../types";

export const adminI18nManifest: ModuleManifest = {
  id: "admin-i18n",
  name: "Admin: translation manager",
  description: "Per-locale translation editor with sync / export / import / status to Firestore.",
  requires: ["admin-core"],
  routes: {
    admin: ["admin/i18n", "admin/i18n/[targetLocale]"],
    api: [
      "api/admin/i18n/locales",
      "api/admin/i18n/save",
      "api/admin/i18n/upload",
      "api/admin/i18n/download",
      "api/admin/i18n/[targetLocale]",
      "api/admin/i18n/sync",
      "api/admin/i18n/revalidate",
      "api/admin/i18n/status",
      "api/admin/i18n/export",
    ],
  },
  collections: ["i18n"],
  adminSidebar: { label: "translations", href: "/admin/i18n", icon: "Languages", section: "admin-only", order: 100 },
};
