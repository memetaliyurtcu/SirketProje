import type { ModuleManifest } from "../types";

export const adminRevisionsManifest: ModuleManifest = {
  id: "admin-revisions",
  name: "Admin: revision history",
  description: "Git-like diff viewer and revert UI for any tracked CRUD content. Reads revisions emitted by the `revisions` feature.",
  requires: ["admin-core"],
  routes: {
    admin: ["admin/history", "admin/history/[revisionId]"],
    api: [
      "api/admin/revisions",
      "api/admin/revisions/[id]",
      "api/admin/content/[targetType]/[targetId]/history",
    ],
  },
  collections: ["revisions"],
  adminSidebar: { label: "changeHistory", href: "/admin/history", icon: "GitBranch", section: "admin-only", order: 105 },
};
