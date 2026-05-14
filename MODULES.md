# Modular CMS Architecture

This template ships as a **module-based CMS** with three size profiles
(`small`, `medium`, `large`). Each capability is a self-contained
**module** with a manifest; cross-cutting concerns are **features** with
runtime flags. You pick a profile, add or remove individual modules /
features, and everything adjusts — public nav, admin sidebar, route
404s, and CRUD-side-effects (revisions, audit, analytics).

## Quick switch

`cms.config.ts` is the only file you need to edit:

```ts
export const cmsConfig: CmsConfig = {
  profile: "large",                        // small | medium | large
  modules:  { add: [], remove: [] },       // per-module override
  features: { add: [], remove: [] },       // per-feature override
};
```

Resolution order:

```
enabled  =  profile preset
            ∪ overrides.add
            − overrides.remove
            then drop modules whose `requires` is unmet
```

A module whose dependency is missing is dropped silently in production
and warned about in dev. Same shape applies to features.

## Profiles

| Module / feature              | small | medium | large |
|---|:-:|:-:|:-:|
| home, our-project, contact, partners, downloads | ✓ | ✓ | ✓ |
| events, publications, project-activities, pages |   | ✓ | ✓ |
| deliverables                                    |   |   | ✓ |
| admin-core (login, layout, RBAC)                |   | ✓ | ✓ |
| admin-dashboard, admin-settings, admin-users    |   | ✓ | ✓ |
| admin-messages                                  |   | ✓ | ✓ |
| admin-partners, admin-events, admin-publications, admin-downloads, admin-project-activities, admin-pages |   | ✓ | ✓ |
| admin-i18n (translation manager)                |   |   | ✓ |
| admin-audit (audit log viewer)                  |   |   | ✓ |
| admin-analytics (dashboard)                     |   |   | ✓ |
| admin-revisions (history + revert UI)           |   |   | ✓ |
| **feature** `maintenance-mode`                  | ✓ | ✓ | ✓ |
| **feature** `audit-log`                         |   | ✓ | ✓ |
| **feature** `rich-text`                         |   | ✓ | ✓ |
| **feature** `revisions`                         |   |   | ✓ |
| **feature** `analytics-tracking`                |   |   | ✓ |
| **feature** `page-builder`                      |   |   | ✓ |

## Architecture

```
modules/
  types.ts                    ModuleId, FeatureFlag, ModuleManifest, CmsConfig types
  manifests/                  one file per module, exports a ModuleManifest
    index.ts                  ALL_MANIFESTS, MANIFESTS_BY_ID
    home.ts, partners.ts, ...
    admin-core.ts, admin-events.ts, ...
  profiles/
    small.ts, medium.ts, large.ts, index.ts
  registry.ts                 isModuleEnabled / isFeatureEnabled / getEnabledModules / getAdminSidebarEntries
  guard.ts                    requireModule / requireFeature  (calls notFound)
  path-matcher.ts             helper used by proxy.ts to 404 disabled API paths
  icons.ts                    icon name → lucide component map
cms.config.ts                 the one-line knob
```

### What each module manifest declares

```ts
{
  id: "events",
  name: "Events",
  description: "...",
  requires: ["admin-core"],   // for admin-* modules; resolved automatically
  routes: {
    public: ["(public)/events", "(public)/events/[slug]"],
    admin:  ["admin/events", "admin/events/[id]"],
    api:    ["api/admin/events", "api/admin/events/[id]"],
  },
  collections: ["events"],
  adminSidebar: { label, href, icon, section, order },
}
```

Routes are claims for two purposes:

1. **Documentation** — discoverable inventory of what each module owns.
2. **API gating** — `proxy.ts` 404s any request whose path is owned
   by a disabled module's `routes.api[]`.

## How "off" actually works

- **Public + admin pages**: each module folder has a thin `layout.tsx`
  that calls `requireModule(id)` → `notFound()`. Disabled module = 404.
  Home and admin dashboard call `requireModule()` directly in the page.
- **API routes**: `proxy.ts` middleware checks every `/api/*` request
  against the disabled-module path patterns and returns a 404 JSON body.
  Single enforcement point, no per-route edits.
- **Public nav**: `components/header.tsx` builds its tree conditionally
  via `isModuleEnabled(...)`. Empty parent groups collapse.
- **Admin sidebar / dock / mobile**: all three render
  `getAdminSidebarEntries()`, sorted by manifest `order`. Editors see
  only `section: "main"`; admins see everything.
- **Cross-cutting features**: `createRevision`, `recordAnalyticsEvent`,
  `recordAuditLog`, `logAdminAction` short-circuit at the top of the
  function when their flag is off — call sites stay unchanged across
  profiles.

## Common overrides

```ts
// Large profile but turn off the i18n manager UI
profile: "large",
modules: { remove: ["admin-i18n"] },

// Small profile but add the contact-message inbox
profile: "small",
modules: { add: ["admin-core", "admin-messages", "admin-settings"] },

// Medium profile but record revisions anyway
profile: "medium",
features: { add: ["revisions"] },
```

## Adding a new module

1. Create `modules/manifests/<id>.ts` exporting a `ModuleManifest`.
2. Add the id to `ModuleId` in `modules/types.ts`.
3. Append to `ALL_MANIFESTS` in `modules/manifests/index.ts`.
4. Reference it from one or more profile presets.
5. If it owns routes, drop a `layout.tsx` in the route folder that
   calls `requireModule("<id>")`.
6. If it has an admin entry, give it an `adminSidebar` block so the
   sidebar picks it up automatically.

That's the contract. No other file should need to know about your new
module.

## Adding a new feature flag

1. Add the literal to `FeatureFlag` in `modules/types.ts`.
2. Wrap the relevant call sites in `if (!isFeatureEnabled("...")) return`.
3. List it in the profile presets that should enable it.

## Notes on Next.js specifics

- The middleware matcher in `proxy.ts` is statically hand-edited
  because Next.js requires it at build time. The locale list is also
  static for the same reason — `scripts/add-locale.ts` regenerates it
  via in-file markers.
- Layouts can call `notFound()` and Next.js cleanly returns 404 for
  the segment; we use that pattern for module guards.
- `isModuleEnabled` is safe in both server and client components — the
  registry only reads static imports.
