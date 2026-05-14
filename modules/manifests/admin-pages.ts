import type { ModuleManifest } from "../types";

export const adminPagesManifest: ModuleManifest = {
  id: "admin-pages",
  name: "Admin: dynamic pages",
  description: "Create / edit block-based dynamic pages stored in `sitePages` (often paired with the `page-builder` feature).",
  requires: ["admin-core", "pages"],
  routes: {
    admin: ["admin/pages"],
    api: ["api/admin/pages", "api/admin/pages/[id]"],
  },
  adminSidebar: { label: "pages", href: "/admin/pages", icon: "FileText", section: "main", order: 80 },
};
