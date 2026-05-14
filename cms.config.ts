/**
 * CMS configuration — the one-line knob for sizing and customising the
 * template. See MODULES.md for the full module catalogue and the
 * resolution semantics.
 *
 * Quick reference:
 *   profile: "small" | "medium" | "large"
 *
 *     small  — public site only (home, about, contact, partners, downloads)
 *     medium — public site + admin CMS, no revisions/analytics/i18n-manager
 *     large  — everything (default)
 *
 * Per-module overrides:
 *   modules: { add: [...], remove: [...] }
 *
 *   Example — large profile but turn off the i18n manager UI:
 *     profile: "large",
 *     modules: { remove: ["admin-i18n"] },
 *
 *   Example — small profile but add the contact-message inbox:
 *     profile: "small",
 *     modules: { add: ["admin-core", "admin-messages", "admin-settings"] },
 *
 * Per-feature overrides (cross-cutting flags):
 *   features: { add: [...], remove: [...] }
 *
 *   Example — medium profile but record revisions anyway:
 *     profile: "medium",
 *     features: { add: ["revisions"] },
 *
 * Module dependencies are resolved automatically — if you add a module
 * whose `requires` list isn't satisfied, it's dropped with a console
 * warning in development.
 */

import type { CmsConfig } from "./modules/types";

export const cmsConfig: CmsConfig = {
  profile: "large",
  modules: {
    add: [],
    remove: [],
  },
  features: {
    add: [],
    remove: [],
  },
};
