import type { ModuleManifest } from "../types";

export const adminPublicationsManifest: ModuleManifest = {
  id: "admin-publications",
  name: "Admin: publications CRUD",
  description: "Manage publication records — abstract, authors, keywords, type, year, PDF attachments.",
  requires: ["admin-core", "publications"],
  routes: {
    admin: ["admin/publications", "admin/publications/[id]"],
    api: ["api/admin/publications", "api/admin/publications/[id]"],
  },
  adminSidebar: { label: "publications", href: "/admin/publications", icon: "BookOpen", section: "main", order: 40 },
};
