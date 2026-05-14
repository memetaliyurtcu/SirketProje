import type { ModuleManifest } from "../types";

export const adminAnalyticsManifest: ModuleManifest = {
  id: "admin-analytics",
  name: "Admin: analytics dashboard",
  description: "KPIs, charts, top content, geo heatmap. Reads events emitted by the `analytics-tracking` feature.",
  requires: ["admin-core"],
  routes: {
    admin: ["admin/analytics"],
    api: ["api/admin/analytics-data", "api/analytics/pageview"],
  },
  collections: ["analyticsDaily"],
  adminSidebar: { label: "analytics", href: "/admin/analytics", icon: "BarChart", section: "main", order: 60 },
};
