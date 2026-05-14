/**
 * GrowthBook A/B testing integration.
 *
 * Uses the GrowthBook REST API directly (no SDK dependency).
 * Set the following env vars to enable:
 *   GROWTHBOOK_API_HOST   — e.g. https://cdn.growthbook.io (default)
 *   GROWTHBOOK_CLIENT_KEY — SDK connection key from GrowthBook dashboard
 *
 * When neither variable is set all feature checks return their fallback
 * value so the site works normally without A/B testing configured.
 */

const DEFAULT_HOST = "https://cdn.growthbook.io"

export interface GrowthBookFeature<T = unknown> {
  defaultValue: T
  rules?: unknown[]
}

export interface GrowthBookPayload {
  features: Record<string, GrowthBookFeature>
  experiments?: unknown[]
}

// In-memory cache keyed by client key (refreshed every 60s)
const cache = new Map<string, { payload: GrowthBookPayload; fetchedAt: number }>()
const CACHE_TTL_MS = 60_000

async function fetchFeatures(): Promise<GrowthBookPayload | null> {
  const clientKey = process.env.GROWTHBOOK_CLIENT_KEY
  if (!clientKey) return null

  const cached = cache.get(clientKey)
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) return cached.payload

  const host = (process.env.GROWTHBOOK_API_HOST ?? DEFAULT_HOST).replace(/\/$/, "")

  try {
    const res = await fetch(`${host}/api/features/${clientKey}`, { cache: "no-store" })
    if (!res.ok) return null
    const payload = (await res.json()) as GrowthBookPayload
    cache.set(clientKey, { payload, fetchedAt: Date.now() })
    return payload
  } catch {
    return null
  }
}

/**
 * Get all feature flags from GrowthBook.
 * Returns an empty object when not configured.
 */
export async function getFeatures(): Promise<Record<string, GrowthBookFeature>> {
  const payload = await fetchFeatures()
  return payload?.features ?? {}
}

/**
 * Evaluate a feature flag.
 *
 * @param key       Feature key as defined in GrowthBook
 * @param fallback  Value to return when GrowthBook is not configured or the
 *                  feature key does not exist
 */
export async function isFeatureOn(key: string, fallback = false): Promise<boolean> {
  const features = await getFeatures()
  const feature = features[key]
  if (!feature) return fallback
  return Boolean(feature.defaultValue)
}

/**
 * Get the value of a feature flag (typed).
 */
export async function getFeatureValue<T>(key: string, fallback: T): Promise<T> {
  const features = await getFeatures()
  const feature = features[key]
  if (!feature) return fallback
  return (feature.defaultValue as T) ?? fallback
}
