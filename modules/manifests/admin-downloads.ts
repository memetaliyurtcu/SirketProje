import type { ModuleManifest } from "../types";

export const adminDownloadsManifest: ModuleManifest = {
  id: "admin-downloads",
  name: "Admin: downloads CRUD",
  description: "Upload, categorise, and track file downloads.",
  requires: ["admin-core", "downloads"],
  routes: {
    admin: ["admin/downloads", "admin/downloads/new", "admin/downloads/[id]"],
    api: ["api/admin/downloads", "api/admin/downloads/[id]", "api/admin/downloads/titles", "api/admin/upload"],
  },
  adminSidebar: { label: "downloads", href: "/admin/downloads", icon: "Download", section: "main", order: 50 },
};
