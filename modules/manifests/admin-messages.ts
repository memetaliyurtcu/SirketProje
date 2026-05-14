import type { ModuleManifest } from "../types";

export const adminMessagesManifest: ModuleManifest = {
  id: "admin-messages",
  name: "Admin: messages",
  description: "Inbox for contact form submissions.",
  requires: ["admin-core", "contact"],
  routes: {
    admin: ["admin/messages"],
    api: ["api/admin/messages", "api/admin/messages/[id]"],
  },
  adminSidebar: { label: "messages", href: "/admin/messages", icon: "MessageSquare", section: "main", order: 70 },
};
