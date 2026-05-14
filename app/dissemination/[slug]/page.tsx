import { redirect } from "@/i18n/routing";
import { DEFAULT_LOCALE } from "@/i18n/config";

/**
 * Redirect non-localized dissemination URLs to the default locale
 * /dissemination/[slug] → /[locale]/deliverables/[slug]
 */
export default async function DisseminationRedirect({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  redirect({
    href: `/deliverables/${slug}`,
    locale: DEFAULT_LOCALE,
  });
}
