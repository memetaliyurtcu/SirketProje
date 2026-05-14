/**
 * Resolves the active CMS configuration into:
 *   - the set of enabled modules (after dependency resolution)
 *   - the set of enabled cross-cutting features
 *
 * Resolution is memoised at module load — `cms.config.ts` is a static
 * import, so the result never changes during a process lifetime.
 */

import { cmsConfig } from "../cms.config";
import { ALL_MANIFESTS, MANIFESTS_BY_ID } from "./manifests";
import { PROFILES } from "./profiles";
import type { FeatureFlag, ModuleId, ModuleManifest } from "./types";

const ALWAYS_ON: ModuleId[] = ["core"];

function resolveSet<T extends string>(
  base: readonly T[],
  override: { add?: T[]; remove?: T[] } | undefined,
): Set<T> {
  const set = new Set<T>(base);
  override?.add?.forEach((id) => set.add(id));
  override?.remove?.forEach((id) => set.delete(id));
  return set;
}

function resolveModules(): ReadonlyArray<ModuleManifest> {
  const profile = PROFILES[cmsConfig.profile];
  const requested = resolveSet<ModuleId>(
    [...ALWAYS_ON, ...profile.modules],
    cmsConfig.modules,
  );

  // Drop modules whose dependencies aren't met. Iterate to a fixed
  // point so transitive misses cascade (A requires B, B requires C; if
  // C is removed, both A and B drop).
  let changed = true;
  while (changed) {
    changed = false;
    for (const id of requested) {
      const m = MANIFESTS_BY_ID[id];
      if (!m) {
        if (process.env.NODE_ENV !== "production") {
          console.warn(`[cms] Unknown module id "${id}" — ignoring.`);
        }
        requested.delete(id);
        changed = true;
        continue;
      }
      const deps = m.requires ?? [];
      if (deps.some((d) => !requested.has(d))) {
        if (process.env.NODE_ENV !== "production") {
          console.warn(`[cms] Module "${id}" disabled — missing dependency.`);
        }
        requested.delete(id);
        changed = true;
      }
    }
  }

  return ALL_MANIFESTS.filter((m) => requested.has(m.id));
}

const enabledModules = resolveModules();
const enabledModuleIds = new Set<ModuleId>(enabledModules.map((m) => m.id));

const enabledFeatures = resolveSet<FeatureFlag>(
  PROFILES[cmsConfig.profile].features,
  cmsConfig.features,
);

// ---------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------

export function getEnabledModules(): ReadonlyArray<ModuleManifest> {
  return enabledModules;
}

export function isModuleEnabled(id: ModuleId): boolean {
  return enabledModuleIds.has(id);
}

export function isAnyModuleEnabled(...ids: ModuleId[]): boolean {
  return ids.some(isModuleEnabled);
}

export function isFeatureEnabled(flag: FeatureFlag): boolean {
  return enabledFeatures.has(flag);
}

export function getEnabledFeatures(): ReadonlyArray<FeatureFlag> {
  return Array.from(enabledFeatures);
}

/**
 * Sidebar entries for enabled admin modules, sorted by `order`.
 * `section` is preserved so the sidebar component can split the list.
 */
export function getAdminSidebarEntries(): Array<{
  id: ModuleId;
  label: string;
  href: string;
  icon: string;
  section: "main" | "admin-only";
  order: number;
}> {
  return enabledModules
    .filter((m): m is ModuleManifest & { adminSidebar: NonNullable<ModuleManifest["adminSidebar"]> } =>
      Boolean(m.adminSidebar),
    )
    .map((m) => ({ id: m.id, ...m.adminSidebar }))
    .sort((a, b) => a.order - b.order);
}

/** Active profile name — useful for diagnostics / debug pages. */
export function getActiveProfile(): typeof cmsConfig.profile {
  return cmsConfig.profile;
}
