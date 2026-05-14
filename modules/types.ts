/**
 * Type definitions for the CMS module system.
 *
 * A "module" is a self-contained capability — a public section, an admin
 * panel, or both — that can be turned on/off without code changes. A
 * "feature" is a cross-cutting flag (revisions, analytics, audit logs,
 * page-builder) that affects multiple modules.
 *
 * The active set is computed at runtime from `cms.config.ts`:
 *
 *   enabled modules  = profile.modules ∪ overrides.add − overrides.remove
 *   enabled features = profile.features ∪ overrides.add − overrides.remove
 *
 * with a final dependency-resolution pass that drops any module whose
 * `requires` list isn't fully satisfied.
 */

export type ProfileName = "small" | "medium" | "large"

/**
 * Stable identifiers for every pluggable module. Keep these in sync with
 * the manifests in `modules/manifests/` and the profile presets in
 * `modules/profiles/`. Adding a module: add an id here, drop a manifest
 * file, reference it from one or more profiles.
 */
export type ModuleId =
  // Always-on core (cannot be disabled — listed for reference)
  | "core"
  // Public sections
  | "home"
  | "our-project"
  | "contact"
  | "partners"
  | "events"
  | "publications"
  | "downloads"
  | "project-activities"
  | "deliverables"
  | "pages"
  // Admin shell + global admin panels
  | "admin-core"
  | "admin-dashboard"
  | "admin-users"
  | "admin-messages"
  | "admin-settings"
  | "admin-themes"
  | "admin-i18n"
  | "admin-audit"
  | "admin-analytics"
  | "admin-revisions"
  // Per-collection admin panels (auto-paired with their public counterpart)
  | "admin-partners"
  | "admin-events"
  | "admin-publications"
  | "admin-downloads"
  | "admin-project-activities"
  | "admin-pages"

/**
 * Cross-cutting feature flags. Different from modules — a feature
 * generally affects behaviour inside other modules rather than owning
 * its own routes.
 */
export type FeatureFlag =
  | "revisions" // record CRUD diffs, enable revert UI
  | "audit-log" // log every admin action
  | "analytics-tracking" // record pageview / content_view events
  | "page-builder" // @react-page visual editor in admin/pages
  | "rich-text" // Quill editor in admin forms
  | "maintenance-mode" // admin can flip the public site into maintenance

export interface ModuleManifest {
  id: ModuleId
  /** Short, human display name */
  name: string
  /** One-line description shown in `MODULES.md` */
  description: string
  /**
   * Modules that must also be enabled. If any is missing, this module
   * is dropped from the resolved set (with a console.warn in dev).
   */
  requires?: ModuleId[]
  /**
   * Route paths owned by this module — used for route guards (matched
   * against the request pathname) and for an optional carve-out script.
   * Paths are relative to `app/[locale]/` for public/admin routes and to
   * `app/api/` for api routes.
   */
  routes?: {
    public?: string[]
    admin?: string[]
    api?: string[]
  }
  /** Firestore collections owned or read by this module */
  collections?: string[]
  /**
   * Hint for the admin sidebar — used by the registry helper that
   * builds sidebar entries dynamically. Public nav is hand-stitched in
   * `components/header.tsx` for layout reasons.
   */
  adminSidebar?: {
    label: string // i18n key under Admin.nav, e.g. "partners"
    href: string // e.g. "/admin/partners"
    icon: string // lucide-react icon name
    section: "main" | "admin-only"
    /** Lower number renders earlier */
    order: number
  }
}

export interface ProfilePreset {
  name: ProfileName
  /** Modules enabled in this preset (in addition to always-on `core`). */
  modules: ModuleId[]
  /** Cross-cutting features enabled in this preset. */
  features: FeatureFlag[]
}

export interface CmsConfig {
  /** Starting profile preset. Switch with one edit. */
  profile: ProfileName
  /** Per-module deviations from the preset. */
  modules?: {
    add?: ModuleId[]
    remove?: ModuleId[]
  }
  /** Per-feature deviations from the preset. */
  features?: {
    add?: FeatureFlag[]
    remove?: FeatureFlag[]
  }
}
