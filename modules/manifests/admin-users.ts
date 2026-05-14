import type { ModuleManifest } from "../types";

export const adminUsersManifest: ModuleManifest = {
  id: "admin-users",
  name: "Admin: users",
  description: "User management — create / role-change / deactivate admin users. Admin role required.",
  requires: ["admin-core"],
  routes: {
    admin: ["admin/users"],
    api: ["api/admin/users", "api/admin/users/[uid]"],
  },
  collections: ["adminUsers"],
  adminSidebar: { label: "users", href: "/admin/users", icon: "Users", section: "admin-only", order: 90 },
};
