import type { ModuleManifest } from "../types";

export const adminProjectActivitiesManifest: ModuleManifest = {
  id: "admin-project-activities",
  name: "Admin: project activities CRUD",
  description: "Manage project activities — categorisation, gallery, attachments, content blocks.",
  requires: ["admin-core", "project-activities"],
  routes: {
    admin: ["admin/project-activity", "admin/project-activity/[id]"],
    api: ["api/admin/project-activities", "api/admin/project-activities/[id]"],
  },
  adminSidebar: { label: "projectActivity", href: "/admin/project-activity", icon: "Calendar", section: "main", order: 20 },
};
