import type { ProfilePreset } from "../types";
import { mediumProfile } from "./medium";

/**
 * Full enterprise profile. Everything from medium plus deliverables,
 * the i18n manager UI, revision tracking with diff/revert, analytics
 * dashboard, audit logs, and the visual page builder.
 *
 * This is the template default. Switch to `medium` or `small` in
 * `cms.config.ts` for slimmer projects, or override individual
 * modules / features without changing the profile.
 */
export const largeProfile: ProfilePreset = {
  name: "large",
  modules: [
    ...mediumProfile.modules,
    "deliverables",
    "admin-i18n",
    "admin-audit",
    "admin-analytics",
    "admin-revisions",
  ],
  features: [
    ...mediumProfile.features,
    "revisions",
    "analytics-tracking",
    "page-builder",
  ],
};
