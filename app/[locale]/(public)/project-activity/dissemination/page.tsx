import type { Metadata } from "next";
import Link from "next/link";
import { Users, Presentation, Calendar, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";
import { UnderDevelopmentBadge } from "@/components/wip/under-development-badge";
import ScrollReveal from "@/components/scroll-reveal";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getProjectActivities } from "@/lib/data";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "ProjectActivity" });
  return {
    title: t("categories.dissemination.title"),
    description: t("categories.dissemination.desc"),
  };
}

export default async function DisseminationPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("ProjectActivity");

  // Fetch existing activity counts
  const [tpmActivities, multiplierActivities] = await Promise.all([
    getProjectActivities("tpm"),
    getProjectActivities("multiplier-event"),
  ]);

  const getHref = (href: string) => {
    if (href.startsWith("http") || href.startsWith("#")) {
      return href;
    }
    return `/${locale}${href}`;
  };

  const subPages = [
    {
      key: "multiplierEvents",
      href: "/project-activity/dissemination/multiplier-events",
      icon: Users,
      count: undefined,
    },
    {
      key: "trainingWorkshops",
      href: "/project-activity/dissemination/training-workshops",
      icon: Presentation,
      count: undefined,
    },
  ];

  return (
    <div className="min-h-screen pb-16">
      <PageHeader
        title={t("categories.dissemination.title")}
        description={t("categories.dissemination.desc")}
        backLinkHref="/project-activity"
        backLinkText={t("backToActivities")}
      />

      <section className="py-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {subPages.map((page, index) => (
              <ScrollReveal key={page.key} delay={index * 0.1}>
                <Card className="h-full border-border/50">
                  <CardHeader>
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                      <page.icon className="w-6 h-6 text-primary" />
                    </div>
                    <CardTitle>{t(`subCategories.${page.key}.title`)}</CardTitle>
                    <CardDescription>
                      {t(`subCategories.${page.key}.desc`)}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button asChild className="w-full">
                      <Link href={getHref(page.href)}>
                        {t("explore")}
                        <ArrowRight className="ml-2 w-4 h-4" />
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
