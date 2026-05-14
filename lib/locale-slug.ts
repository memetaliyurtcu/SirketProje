/**
 * Per-locale URL slug utilities.
 *
 * A `LocalizedSlug` is either:
 *   - a plain string (backward-compatible, same slug for all locales)
 *   - a Record<locale, slug> map (e.g. { en: "smart-farming", de: "smart-farming-de" })
 *
 * Consumers should call `getLocalizedSlug(doc.slug, locale)` instead of
 * accessing `doc.slug` directly to be forward-compatible when per-locale
 * slugs are introduced.
 */

export type LocalizedSlug = string | Record<string, string>

const DEFAULT_LOCALE = "en"

/**
 * Resolve the slug for a given locale, with cascade:
 *   exact locale → fallback locale (en) → first available → empty string
 */
export function getLocalizedSlug(
  slug: LocalizedSlug | undefined | null,
  locale: string,
  fallbackLocale = DEFAULT_LOCALE,
): string {
  if (!slug) return ""
  if (typeof slug === "string") return slug

  return slug[locale] ?? slug[fallbackLocale] ?? Object.values(slug)[0] ?? ""
}

/**
 * Normalise a LocalizedSlug into a full map for all given locales.
 * Plain strings are broadcast to every locale.
 */
export function normalizeSlug(slug: LocalizedSlug, locales: string[]): Record<string, string> {
  if (typeof slug === "string") {
    return Object.fromEntries(locales.map((l) => [l, slug]))
  }
  return Object.fromEntries(locales.map((l) => [l, slug[l] ?? slug[DEFAULT_LOCALE] ?? ""]))
}

/**
 * Validate that all locale slugs match the slug format
 * (lowercase alphanumeric with hyphens).
 */
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function validateLocalizedSlug(slug: LocalizedSlug): string[] {
  const errors: string[] = []
  if (typeof slug === "string") {
    if (!SLUG_RE.test(slug)) errors.push(`Slug "${slug}" is not valid`)
    return errors
  }
  for (const [locale, s] of Object.entries(slug)) {
    if (s && !SLUG_RE.test(s)) {
      errors.push(`Slug for locale "${locale}" ("${s}") is not valid`)
    }
  }
  return errors
}
