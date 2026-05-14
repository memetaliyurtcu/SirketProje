import Link from "next/link";
import ScrollReveal from "@/components/scroll-reveal";
import { Button } from "@/components/ui/button";
import { ArrowRight, Users, Calendar } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { getProjectActivities } from "@/lib/data";
import { ProjectActivityCard } from "@/components/project-activity-card";
import type { ProjectActivity, ProjectActivityCategory } from "@/lib/types";

interface UpcomingEventsSectionProps {
  locale: string;
}

interface EventWithCategory extends ProjectActivity {
  eventCategory: ProjectActivityCategory;
}

export async function UpcomingEventsSection({ locale }: UpcomingEventsSectionProps) {
  const t = await getTranslations("Home");

  // Fetch upcoming events from all three categories
  const [tpmMeetings, seminars, multiplierEvents] = await Promise.all([
    getProjectActivities("tpm", 3),
    getProjectActivities("seminar", 3),
    getProjectActivities("multiplier-event", 3),
  ]);

  // Combine and sort by date (most recent first)
  const allEvents: EventWithCategory[] = [
    ...tpmMeetings.map((e) => ({ ...e, eventCategory: "tpm" as ProjectActivityCategory })),
    ...seminars.map((e) => ({ ...e, eventCategory: "seminar" as ProjectActivityCategory })),
    ...multiplierEvents.map((e) => ({ ...e, eventCategory: "multiplier-event" as ProjectActivityCategory })),
  ].sort((a, b) => {
    const dateA = new Date(a.date || 0).getTime();
    const dateB = new Date(b.date || 0).getTime();
    return dateB - dateA; // Most recent first
  }).slice(0, 6); // Show top 6 events

  if (allEvents.length === 0) {
    return null;
  }

  const getHref = (href: string) => {
    if (href.startsWith("http") || href.startsWith("#")) {
      return href;
    }
    return `/${locale}${href}`;
  };

  const getCategoryIcon = (category: ProjectActivityCategory) => {
    switch (category) {
      case "tpm":
        return <Users className="w-4 h-4" />;
      case "seminar":
        return <Calendar className="w-4 h-4" />;
      case "multiplier-event":
        return <Users className="w-4 h-4" />;
      default:
        return <Calendar className="w-4 h-4" />;
    }
  };

  const getCategoryLabel = (category: ProjectActivityCategory) => {
    switch (category) {
      case "tpm":
        return "TPM Meeting";
      case "seminar":
        return "Seminar";
      case "multiplier-event":
        return "Multiplier Event";
      default:
        return "Event";
    }
  };

  return (
    <section className="py-24 bg-muted/30">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="text-center mb-12">
            {/*<span className="text-primary font-medium mb-4 block">{t("upcomingEvents.label", { defaultValue: "Upcoming Events" })}</span>*/}
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">{t("upcomingEvents.title", { defaultValue: "Latest Events & Meetings" })}</h2>
            {/*<p className="text-muted-foreground max-w-2xl mx-auto">
              {t("upcomingEvents.description", { defaultValue: "Stay updated with our latest TPM meetings, seminars, and multiplier events" })}
            </p>*/}
          </div>
        </ScrollReveal>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {allEvents.map((event, index) => (
            <ScrollReveal key={`${event.id}-${event.eventCategory}`} delay={index * 0.1}>
              <div className="relative h-full">
                {/* Category Badge */}
                <div className="absolute top-4 right-4 z-10">
                  <div className="inline-flex items-center gap-1.5 bg-primary/90 text-primary-foreground px-3 py-1 rounded-full text-xs font-medium">
                    {getCategoryIcon(event.eventCategory)}
                    <span>{getCategoryLabel(event.eventCategory)}</span>
                  </div>
                </div>
                <ProjectActivityCard activity={event} />
              </div>
            </ScrollReveal>
          ))}
        </div>

        <div className="text-center mt-12">
          <Button asChild>
            <Link href={getHref("/events")}>
              {t("upcomingEvents.viewEvents", { defaultValue: "View All News" })}
              <ArrowRight className="ml-2 w-4 h-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
