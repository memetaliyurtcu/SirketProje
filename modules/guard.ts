/**
 * Route-level guards for the module system.
 *
 * Use `requireModule()` at the top of a server component or layout to
 * make the route 404 when its module is disabled. Use `moduleResponse()`
 * inside an API handler to short-circuit with a JSON 404.
 *
 *   // app/[locale]/(public)/events/page.tsx
 *   export default async function EventsPage() {
 *     requireModule("events");
 *     // ...
 *   }
 *
 *   // app/api/admin/events/route.ts
 *   export async function GET() {
 *     const blocked = moduleResponse("admin-events");
 *     if (blocked) return blocked;
 *     // ...
 *   }
 */

import { notFound } from "next/navigation";
import { isFeatureEnabled, isModuleEnabled } from "./registry";
import type { FeatureFlag, ModuleId } from "./types";

export function requireModule(id: ModuleId): void {
  if (!isModuleEnabled(id)) notFound();
}

export function requireFeature(flag: FeatureFlag): void {
  if (!isFeatureEnabled(flag)) notFound();
}

/**
 * For API route handlers — returns a 404 Response if the module is
 * disabled, or undefined otherwise. Caller must `return` the response.
 */
export function moduleResponse(id: ModuleId): Response | undefined {
  if (isModuleEnabled(id)) return undefined;
  return new Response(JSON.stringify({ error: "Module disabled" }), {
    status: 404,
    headers: { "Content-Type": "application/json" },
  });
}

export function featureResponse(flag: FeatureFlag): Response | undefined {
  if (isFeatureEnabled(flag)) return undefined;
  return new Response(JSON.stringify({ error: "Feature disabled" }), {
    status: 404,
    headers: { "Content-Type": "application/json" },
  });
}
