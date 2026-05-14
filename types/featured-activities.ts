export interface FeaturedActivityImage {
  src: string | null;
  alt: string;
}

export interface FeaturedActivity {
  id: string;
  title: string;
  description: string;
  href: string;
  images: FeaturedActivityImage[];
  badge?: string;
  tags?: string[];
}

/**
 * Free-form id so projects can add or rename featured slots without touching
 * the type. Use kebab-case in config and i18n keys (camelCase form is also
 * looked up under Home.activities.<idCamelCase>).
 */
export type FeaturedActivityId = string;

export interface FeaturedActivityConfigItem {
  id: FeaturedActivityId;
  /** Slug of a project-activity to load from Firestore (optional). */
  slug?: string;
  /**
   * If true, the slot is built by aggregating all project-activities (e.g.
   * an "events" tile that pulls cover images from every activity).
   */
  aggregate?: boolean;
  fallbackTitle: string;
  fallbackDescription: string;
  fallbackImages: (string | null)[];
  href: string;
  /**
   * Optional overrides for translation keys under Home.* — when omitted,
   * Home.activities.<idCamelCase>.title / description is tried.
   */
  titleKey?: string;
  descriptionKey?: string;
}
