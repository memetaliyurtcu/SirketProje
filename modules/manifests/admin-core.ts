import type { ModuleManifest } from "../types";

export const adminCoreManifest: ModuleManifest = {
  id: "admin-core",
  name: "Admin shell",
  description: "Login, layout, sidebar, header, RBAC checks, denied page, profile editor. Required by every other admin-* module.",
  routes: {
    admin: ["admin", "admin/login", "admin/denied", "admin/profile"],
    api: ["api/admin/profile"],
  },
};
