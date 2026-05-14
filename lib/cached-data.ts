/**
 * Cached wrappers for public-facing data fetchers.
 *
 * Use these in Server Components and route handlers that serve public pages.
 * Admin routes should import directly from `./data` for fresh uncached reads.
 *
 * Cache lifetime: 1 hour (3600 s). Invalidated on-demand via `revalidatePath()`
 * which is called from every admin create/update/delete route.
 */
import { unstable_cache } from "next/cache"
import {
  getPartners,
  getProjectActivities,
  getProjectActivityBySlug,
  getPublications,
  getPublicationBySlug,
  getDownloads,
  getDeliverables,
  getStats,
  getEvents,
  getEventBySlug,
} from "./data"

const REVALIDATE = 3600

export const getCachedPartners = unstable_cache(
  async (locale = "en") => getPartners(locale),
  ["partners"],
  { revalidate: REVALIDATE, tags: ["partners"] }
)

export const getCachedProjectActivities = unstable_cache(
  async (category?: string, limit?: number, locale = "en", excludeCategory?: string) =>
    getProjectActivities(category, limit, locale, excludeCategory),
  ["project-activities"],
  { revalidate: REVALIDATE, tags: ["project-activities"] }
)

export const getCachedProjectActivityBySlug = unstable_cache(
  async (slug: string, locale = "en") => getProjectActivityBySlug(slug, locale),
  ["project-activity-by-slug"],
  { revalidate: REVALIDATE, tags: ["project-activities"] }
)

export const getCachedPublications = unstable_cache(
  async (limit?: number, locale = "en") => getPublications(limit, locale),
  ["publications"],
  { revalidate: REVALIDATE, tags: ["publications"] }
)

export const getCachedPublicationBySlug = unstable_cache(
  async (slug: string, locale = "en") => getPublicationBySlug(slug, locale),
  ["publication-by-slug"],
  { revalidate: REVALIDATE, tags: ["publications"] }
)

export const getCachedDownloads = unstable_cache(
  async (category?: string, limit?: number, locale = "en") =>
    getDownloads(category, limit, locale),
  ["downloads"],
  { revalidate: REVALIDATE, tags: ["downloads"] }
)

export const getCachedDeliverables = unstable_cache(
  async (limit?: number, locale = "en") => getDeliverables(limit, locale),
  ["deliverables"],
  { revalidate: REVALIDATE, tags: ["deliverables"] }
)

export const getCachedStats = unstable_cache(
  async () => getStats(),
  ["stats"],
  { revalidate: REVALIDATE, tags: ["stats"] }
)

export const getCachedEvents = unstable_cache(
  async (limit?: number, locale = "en") => getEvents(limit, locale),
  ["events"],
  { revalidate: REVALIDATE, tags: ["events"] }
)

export const getCachedEventBySlug = unstable_cache(
  async (slug: string, locale = "en") => getEventBySlug(slug, locale),
  ["event-by-slug"],
  { revalidate: REVALIDATE, tags: ["events"] }
)
