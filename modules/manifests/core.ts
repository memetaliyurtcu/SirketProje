import type { ModuleManifest } from "../types";

/**
 * Always-on shell — auth providers, locale routing, theme/maintenance
 * gate. Listed in the registry for completeness; profiles never disable
 * it.
 */
export const coreManifest: ModuleManifest = {
  id: "core",
  name: "Core",
  description: "Auth context, locale routing, theme provider, maintenance gate. Always on.",
  routes: {
    api: ["api/auth/check-admin", "api/auth/logout", "api/maintenance-status"],
  },
  collections: ["adminUsers"],
};
