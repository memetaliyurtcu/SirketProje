"use client";

import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  FlaskConical,
  Beaker,
  Brain,
  Cpu,
  Users,
  Presentation,
  Calendar,
  Smartphone,
  BookOpen,
  Video,
  type LucideIcon
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { UnderDevelopmentBadge } from "@/components/wip/under-development-badge";
import { WipPlaceholder } from "@/components/wip/wip-placeholder";
import ScrollReveal from "@/components/scroll-reveal";
import { cn } from "@/lib/utils";
import { useLocale } from "next-intl";

const ICON_MAP: Record<string, LucideIcon> = {
  "FlaskConical": FlaskConical,
  "Beaker": Beaker,
  "Brain": Brain,
  "Cpu": Cpu,
  "Users": Users,
  "Presentation": Presentation,
  "Calendar": Calendar,
  "Smartphone": Smartphone,
  "BookOpen": BookOpen,
  "Video": Video,
};

interface DeliverablesSectionProps {
  /** Section anchor ID for hash navigation */
  id: string;
  /** Section title */
  title: string;
  /** Section description */
  description: string;
  /** Icon name for the section */
  iconName: string;
  /** Gallery images */
  images: string[];
  /** Content paragraphs (can be WIP placeholders) */
  content?: string[];
  /** Link to project activity page */
  projectActivityHref: string;
  /** CTA label */
  viewDetailsLabel?: string;
  /** Source references for content */
  sources?: string[];
  /** Is this section work-in-progress */
  isWip?: boolean;
  /** WIP badge label */
  wipLabel?: string;
  /** Additional CSS classes */
  className?: string;
}

/**
 * Anchored section for a deliverable item on the Deliverables page.
 */
export function DeliverablesSection({
  id,
  title,
  description,
  iconName,
  images,
  content = [],
  projectActivityHref,
  viewDetailsLabel = "View Details",
  sources = [],
  isWip = false,
  wipLabel = "Under Development",
  index = 0,
  className,
}: DeliverablesSectionProps & { index?: number }) {
  const locale = useLocale();
  const hasImages = images.length > 0;
  const hasContent = content.length > 0;
  const Icon = ICON_MAP[iconName] || FlaskConical;
  const isReversed = index % 2 !== 0;

  const getHref = (href: string) => {
    if (href.startsWith("http") || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
      return href;
    }
    return `/${locale}${href}`;
  };

  return (
    <section
      id={id}
      className={cn("scroll-mt-24 py-16", className)}
    >
      <ScrollReveal>
        <div className="grid md:grid-cols-2 gap-12 items-center">
          {/* Text Content */}
          <div className={cn("space-y-6", isReversed ? "md:order-2" : "md:order-1")}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 ring-1 ring-primary/20">
                <Icon className="w-5 h-5 text-primary" />
              </div>
              {isWip && (
                <UnderDevelopmentBadge
                  label={wipLabel}
                  size="sm"
                  variant="secondary"
                />
              )}
            </div>

            <div>
              <h2 className="text-3xl font-bold leading-tight text-foreground">{title}</h2>
              <p className="text-xl text-muted-foreground mt-3">{description}</p>
            </div>

            {/* Content Body */}
            <div className="prose prose-base text-muted-foreground dark:prose-invert">
              {hasContent ? (
                content.map((paragraph, index) => (
                  <p key={index} className="leading-relaxed">{paragraph}</p>
                ))
              ) : isWip ? (
                <div className="bg-muted/30 border border-dashed border-muted rounded-lg p-4 text-sm">
                  <strong>TODO:</strong> Content pending. Source: {sources.length > 0 ? sources.join(", ") : "Not specified"}
                </div>
              ) : null}
            </div>

            <div className="pt-4">
              <Button asChild size="lg" className="rounded-full px-8">
                <Link href={getHref(projectActivityHref)}>
                  {viewDetailsLabel}
                  <ArrowRight className="ml-2 w-4 h-4" />
                </Link>
              </Button>
            </div>
          </div>

          {/* Media/Images */}
          <div className={cn("relative", isReversed ? "md:order-1" : "md:order-2")}>
            <div className="absolute inset-0 bg-primary/5 blur-3xl rounded-full transform scale-75 opacity-50" />
            <div className={cn(
              "relative rounded-2xl overflow-hidden shadow-2xl ring-1 ring-border/50 bg-card/50 backdrop-blur-sm p-2",
              "transform transition-transform hover:scale-[1.01] duration-500"
            )}>
              <div className="grid grid-cols-2 gap-2">
                {Array.from({ length: 4 }).map((_, idx) => {
                  const src = images[idx]
                  return (
                    <div key={idx} className="aspect-video relative rounded-lg overflow-hidden bg-muted">
                      {src ? (
                        <Image
                          src={src}
                          alt={`${title} image ${idx + 1}`}
                          fill
                          className="object-cover"
                          sizes="(max-width: 768px) 50vw, 25vw"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/5 to-primary/10">
                          <img src="/branding/logo-transparent.png" alt="Project Logo" className="w-12 h-12 object-contain opacity-25" />
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </ScrollReveal>

      {/* Divider */}
      {!isReversed && <div className="hidden border-b border-border/40 mt-16 w-1/2 mx-auto" />} 
    </section>
  );
}

export default DeliverablesSection;
