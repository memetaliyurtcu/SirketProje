import type { ProfilePreset } from "../types"

/**
 * Standard project-site profile. Full content surface area + an admin
 * CMS for everyday editors. No revisions / analytics / page-builder /
 * translation-manager UI yet — those add operational complexity that
 * smaller teams usually don't need.
 */
export const mediumProfile: ProfilePreset = {
  name: "medium",
  modules: [
    "home",
    "our-project",
    "contact",
    "partners",
    "events",
    "publications",
    "downloads",
    "project-activities",
    "pages",
    "admin-core",
    "admin-dashboard",
    "admin-users",
    "admin-messages",
    "admin-settings",
    "admin-themes",
    "admin-partners",
    "admin-events",
    "admin-publications",
    "admin-downloads",
    "admin-project-activities",
    "admin-pages",
  ],
  features: ["audit-log", "rich-text", "maintenance-mode"],
}
