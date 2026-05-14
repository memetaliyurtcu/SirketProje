import { getProjectActivities, getProjectActivityBySlug } from "@/lib/data";
import { FeaturedActivity, FeaturedActivityConfigItem } from "@/types/featured-activities";
import { getTranslations } from "next-intl/server";

const PLACEHOLDER = "/placeholder.svg";

/**
 * Featured activity slots shown on the homepage. Each entry is independent
 * — add, remove, or reorder freely:
 *
 *   - `slug` set: data is loaded from `getProjectActivityBySlug(slug)`.
 *   - `aggregate: true`: tile aggregates cover images from all activities.
 *   - neither: tile renders as a static link with fallback content.
 *
 * i18n keys default to `Home.activities.<idCamelCase>.{title,description}`.
 * Override with `titleKey` / `descriptionKey`.
 */
export const FEATURED_ACTIVITIES_CONFIG: FeaturedActivityConfigItem[] = [
  {
    id: "output-one",
    slug: "output-one",
    fallbackTitle: "Featured Output One",
    fallbackDescription:
      "Replace this fallback by editing config/featured-activities.ts or by creating a project-activity with slug 'output-one' in the admin panel.",
    fallbackImages: [PLACEHOLDER, PLACEHOLDER, PLACEHOLDER, PLACEHOLDER],
    href: "/deliverables#output-one",
  },
  {
    id: "output-two",
    slug: "output-two",
    fallbackTitle: "Featured Output Two",
    fallbackDescription:
      "Replace this fallback by editing config/featured-activities.ts or by creating a project-activity with slug 'output-two' in the admin panel.",
    fallbackImages: [PLACEHOLDER, PLACEHOLDER, PLACEHOLDER, PLACEHOLDER],
    href: "/deliverables#output-two",
  },
  {
    id: "events",
    aggregate: true,
    fallbackTitle: "News & Events",
    fallbackDescription:
      "Project meetings, multiplier events, and workshops across the partnership.",
    fallbackImages: [PLACEHOLDER, PLACEHOLDER, PLACEHOLDER, PLACEHOLDER],
    href: "/events",
    titleKey: "activities.eventsTitle",
    descriptionKey: "activities.eventsDesc",
  },
];

function toCamelCase(id: string): string {
  return id.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
}

function safeTranslate(
  t: (key: string) => string,
  key: string | undefined,
): string | undefined {
  if (!key) return undefined;
  try {
    const value = t(key);
    // next-intl returns the key path on miss when getMessageFallback is set,
    // so treat a value that still equals the key as a miss.
    return value && value !== key ? value : undefined;
  } catch {
    return undefined;
  }
}

export async function fetchFeaturedActivities(
  locale: string = "en",
): Promise<FeaturedActivity[]> {
  const t = await getTranslations("Home");

  const slugged = FEATURED_ACTIVITIES_CONFIG.filter((c) => c.slug);
  const needsAggregate = FEATURED_ACTIVITIES_CONFIG.some((c) => c.aggregate);

  const [activitiesBySlug, allActivities] = await Promise.all([
    Promise.all(
      slugged.map(async (c) => [c.slug!, await getProjectActivityBySlug(c.slug!, locale)] as const),
    ),
    needsAggregate ? getProjectActivities(undefined, undefined, locale) : Promise.resolve([]),
  ]);
  const bySlug = new Map(activitiesBySlug);

  return FEATURED_ACTIVITIES_CONFIG.map((config) => {
    const camel = toCamelCase(config.id);
    const titleKey = config.titleKey ?? `activities.${camel}.title`;
    const descKey = config.descriptionKey ?? `activities.${camel}.description`;

    if (config.aggregate) {
      const aggregated = allActivities
        .map((a) => a.coverImage || (a.gallery || [])[0] || null)
        .filter((img): img is string => !!img);
      const finalImages: (string | null)[] = [...aggregated, null, null, null, null].slice(0, 4);

      return {
        id: config.id,
        title: safeTranslate(t, titleKey) ?? config.fallbackTitle,
        description: safeTranslate(t, descKey) ?? config.fallbackDescription,
        href: config.href,
        images: finalImages.map((src, i) => ({ src, alt: `${config.fallbackTitle} ${i + 1}` })),
      };
    }

    if (config.slug) {
      const activity = bySlug.get(config.slug);
      const sourceImages = activity?.gallery?.length ? activity.gallery : config.fallbackImages;
      return {
        id: config.id,
        title: activity?.title || safeTranslate(t, titleKey) || config.fallbackTitle,
        description:
          activity?.description || safeTranslate(t, descKey) || config.fallbackDescription,
        href: activity ? `/project-activity/${activity.slug}` : config.href,
        images: sourceImages.slice(0, 4).map((src, i) => ({
          src,
          alt: `${config.fallbackTitle} ${i + 1}`,
        })),
      };
    }

    return {
      id: config.id,
      title: safeTranslate(t, titleKey) ?? config.fallbackTitle,
      description: safeTranslate(t, descKey) ?? config.fallbackDescription,
      href: config.href,
      images: config.fallbackImages
        .slice(0, 4)
        .map((src, i) => ({ src, alt: `${config.fallbackTitle} ${i + 1}` })),
    };
  });
}
