import type { ModuleManifest } from "../types";

export const adminDashboardManifest: ModuleManifest = {
  id: "admin-dashboard",
  name: "Admin dashboard",
  description: "Recent-activity overview shown on /admin landing.",
  requires: ["admin-core"],
  routes: {
    api: ["api/admin/stats", "api/admin/recent"],
  },
  adminSidebar: { label: "dashboard", href: "/admin", icon: "LayoutDashboard", section: "main", order: 0 },
};
