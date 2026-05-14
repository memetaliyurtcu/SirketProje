/**
 * Build a list of API path matchers for *disabled* modules. proxy.ts
 * uses this to 404 API requests whose owning module isn't enabled —
 * one enforcement point covering all admin / public API routes.
 *
 * Patterns from manifests look like `api/admin/events/[id]`. We
 * convert them to regex by:
 *   - prefixing `/`
 *   - replacing `[param]` with a non-slash segment match
 *   - anchoring at the end of segment
 */

import { ALL_MANIFESTS } from "./manifests";
import { isModuleEnabled } from "./registry";

function patternToRegex(pattern: string): RegExp {
  const escaped = pattern
    .replace(/[.+?^$()|]/g, (m) => `\\${m}`)
    .replace(/\[[^\]]+\]/g, "[^/]+");
  return new RegExp(`^/${escaped}(?:/|$)`);
}

const disabledApiPatterns: RegExp[] = ALL_MANIFESTS
  .filter((m) => !isModuleEnabled(m.id))
  .flatMap((m) => m.routes?.api ?? [])
  .map(patternToRegex);

/**
 * Returns true if the given pathname falls under a disabled module's
 * API surface. proxy.ts uses this to short-circuit with a 404.
 */
export function isDisabledApiPath(pathname: string): boolean {
  return disabledApiPatterns.some((re) => re.test(pathname));
}
