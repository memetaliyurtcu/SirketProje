import type { ModuleManifest } from "../types";

export const adminAuditManifest: ModuleManifest = {
  id: "admin-audit",
  name: "Admin: audit logs",
  description: "Read-only viewer for the audit log produced by the `audit-log` feature flag.",
  requires: ["admin-core"],
  routes: {
    admin: ["admin/audit-logs"],
    api: ["api/admin/audit-logs", "api/admin/audit"],
  },
  collections: ["auditLogs"],
  adminSidebar: { label: "auditLogs", href: "/admin/audit-logs", icon: "History", section: "admin-only", order: 110 },
};
