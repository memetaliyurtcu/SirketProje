import Link from "next/link";
import { fetchFeaturedActivities } from "@/config/featured-activities";
import { FeaturedActivityCard } from "./featured-activity-card";
import ScrollReveal from "@/components/scroll-reveal";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { getTranslations } from "next-intl/server";

interface FeaturedActivitiesSectionProps {
  locale: string;
}

export async function FeaturedActivitiesSection({ locale }: FeaturedActivitiesSectionProps) {
  const t = await getTranslations("Home");
  const activities = await fetchFeaturedActivities(locale);

  // Feature flag check
  const isEnabled = process.env.NEXT_PUBLIC_FEATURED_ACTIVITIES_ENABLED !== 'false';

  if (!isEnabled) {
    return null;
  }

  const getHref = (href: string) => {
    if (href.startsWith("http") || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
      return href;
    }
    return `/${locale}${href}`;
  };

  return (
    <section className="py-24 relative overflow-hidden">
      <div className="absolute inset-0 bg-muted/30 -skew-y-3 transform origin-top-left scale-110 z-0" />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <ScrollReveal>
          <div className="text-center mb-12">
            <span className="text-primary font-medium mb-4 block">{t("activities.label")}</span>
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              {t("activities.headline")}
            </h2>
            {/*<p className="text-muted-foreground max-w-2xl mx-auto">
              {t("activities.desc")}
            </p>*/}
          </div>
        </ScrollReveal>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {activities.map((activity, index) => (
            <ScrollReveal key={activity.id} delay={index * 0.15}>
              <FeaturedActivityCard activity={activity} />
            </ScrollReveal>
          ))}
        </div>

        <div className="text-center mt-12">
          <Button asChild variant="outline">
            <Link href={getHref("/deliverables")}>
              {t("activities.viewAll")}
              <ArrowRight className="ml-2 w-4 h-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
