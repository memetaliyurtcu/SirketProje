/**
 * Runtime feature-flag overrides persisted in Firestore.
 *
 * The static module registry (modules/registry.ts) is memoised at process
 * start and cannot be changed without a restart. This module gives admins a
 * way to persist override intentions in Firestore so they survive restarts
 * and are visible in the admin UI.
 *
 * Reads are cached for 60 seconds (ISR tag "feature-flags") so the DB is not
 * queried on every request. Call `revalidateTag("feature-flags")` after a
 * write to invalidate.
 */

import { adminDb } from "@/lib/admin"
import { unstable_cache } from "next/cache"

export type RuntimeFlagMap = Record<string, boolean>

export const getRuntimeFeatureFlags = unstable_cache(
  async (): Promise<RuntimeFlagMap> => {
    try {
      const doc = await adminDb.collection("settings").doc("featureFlags").get()
      return doc.exists ? (doc.data() as RuntimeFlagMap) : {}
    } catch {
      return {}
    }
  },
  ["runtime-feature-flags"],
  { revalidate: 60, tags: ["feature-flags"] },
)
