/**
 * Single source of truth for locale configuration.
 *
 * Consumed by:
 * - i18n/routing.ts        (next-intl routing)
 * - proxy.ts               (middleware matcher — derived from LOCALES)
 * - lib/i18n-manager.ts    (admin translation panel)
 * - components/LanguageSwitcher.tsx (UI)
 *
 * To add a locale, prefer the helper:
 *   npx tsx scripts/add-locale.ts <code> <name> <native> <flag>
 *
 * That command updates this registry, scaffolds messages/<code>.json
 * from messages/en.json, and verifies sync. Manual edits to LOCALES
 * also work — every other module reads from here.
 */

export interface LocaleDefinition {
  /** ISO 639-1 code (or BCP 47 with region, e.g. 'pt-BR') */
  code: string;
  /** English display name, e.g. 'German' */
  name: string;
  /** Endonym, e.g. 'Deutsch' */
  native: string;
  /** Emoji flag for the language switcher */
  flag: string;
  /** Text direction */
  dir: 'ltr' | 'rtl';
}

/**
 * Registered locales. Add an entry to support a new language.
 * The default locale must be the first entry.
 */
export const LOCALES: readonly LocaleDefinition[] = [
  { code: 'en', name: 'English', native: 'English', flag: '🇬🇧', dir: 'ltr' },
] as const;

export const SUPPORTED_LOCALES = LOCALES.map((l) => l.code) as readonly string[];
export type SupportedLocale = (typeof LOCALES)[number]['code'];
export const DEFAULT_LOCALE: SupportedLocale = LOCALES[0].code;

const localesByCode: Record<string, LocaleDefinition> = Object.fromEntries(
  LOCALES.map((l) => [l.code, l]),
);

export function getLocale(code: string): LocaleDefinition | undefined {
  return localesByCode[code];
}

export function isSupportedLocale(code: string): code is SupportedLocale {
  return code in localesByCode;
}

/** Middleware matcher pattern, derived from LOCALES — never hand-edit. */
export const LOCALE_MATCHER: string = `/(${SUPPORTED_LOCALES.join('|')})/:path*`;

/** Regex used by middleware/proxy to detect the locale segment in a URL. */
export const LOCALE_PATH_REGEX = new RegExp(
  `^/(${SUPPORTED_LOCALES.join('|')})(?:/|$)`,
);

/** Back-compat lookup tables used by older components. */
export const LOCALE_NAMES: Record<string, string> = Object.fromEntries(
  LOCALES.map((l) => [l.code, `${l.name}${l.native !== l.name ? ` (${l.native})` : ''}`]),
);
export const LOCALE_FLAGS: Record<string, string> = Object.fromEntries(
  LOCALES.map((l) => [l.code, l.flag]),
);
