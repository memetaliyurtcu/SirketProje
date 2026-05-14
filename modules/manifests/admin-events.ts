import type { ModuleManifest } from "../types";

export const adminEventsManifest: ModuleManifest = {
  id: "admin-events",
  name: "Admin: events CRUD",
  description: "Create / edit events — date, location, gallery, attachments, content blocks.",
  requires: ["admin-core", "events"],
  routes: {
    admin: ["admin/events", "admin/events/[id]"],
    api: ["api/admin/events", "api/admin/events/[id]"],
  },
  adminSidebar: { label: "events", href: "/admin/events", icon: "CalendarDays", section: "main", order: 30 },
};
