import type { ModuleManifest } from "../types";

export const adminPartnersManifest: ModuleManifest = {
  id: "admin-partners",
  name: "Admin: partners CRUD",
  description: "Create / edit / order / archive partner records.",
  requires: ["admin-core", "partners"],
  routes: {
    admin: ["admin/partners", "admin/partners/[id]"],
    api: ["api/admin/partners", "api/admin/partners/[id]"],
  },
  adminSidebar: { label: "partners", href: "/admin/partners", icon: "Users", section: "main", order: 10 },
};
