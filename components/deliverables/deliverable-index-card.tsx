"use client";

import Link from "next/link";
import {
  ArrowRight,
  Eye,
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
import { ImageGrid4 } from "./image-grid-4";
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

interface DeliverableIndexCardProps {
  /** Card title */
  title: string;
  /** Card description */
  description: string;
  /** Icon name for the card */
  iconName: string;
  /** Preview images (up to 4) */
  images: string[];
  /** Anchor href for "See in Deliverables" */
  deliverablesHref: string;
  /** Project activity page href for "View Details" */
  projectActivityHref: string;
  /** CTA label for deliverables anchor */
  seeInDeliverablesLabel?: string;
  /** CTA label for project activity page */
  viewDetailsLabel?: string;
  /** Is this item work-in-progress */
  isWip?: boolean;
  /** WIP badge label */
  wipLabel?: string;
  /** Image placeholder label */
  imagePlaceholderLabel?: string;
  /** Additional CSS classes */
  className?: string;
}

/**
 * Index card for the top of the Deliverables page.
 * Shows a 2x2 image preview, title, description, and dual navigation actions.
 */
export function DeliverableIndexCard({
  title,
  description,
  iconName,
  images,
  deliverablesHref,
  projectActivityHref,
  seeInDeliverablesLabel = "See in Deliverables",
  viewDetailsLabel = "View Details",
  isWip = false,
  wipLabel = "Under Development",
  imagePlaceholderLabel = "Asset pending",
  className,
}: DeliverableIndexCardProps) {
  const locale = useLocale();
  const Icon = ICON_MAP[iconName] || FlaskConical; // Fallback to FlaskConical

  const getHref = (href: string) => {
    if (href.startsWith("http") || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
      return href;
    }
    return `/${locale}${href}`;
  };

  return (
    <Card className={cn(
      "h-full border-border/50 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 bg-card/50 backdrop-blur-sm",
      isWip && "border-dashed",
      className
    )}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 ring-1 ring-primary/20 group-hover:bg-primary/20 transition-colors">
              <Icon className="w-6 h-6 text-primary" />
            </div>
            <div>
              <CardTitle className="text-lg leading-tight">{title}</CardTitle>
            </div>
          </div>
          {isWip && (
            <UnderDevelopmentBadge
              label={wipLabel}
              size="sm"
              variant="secondary"
            />
          )}
        </div>
        <CardDescription className="mt-2 line-clamp-2">
          {description}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Image Preview Grid */}
        <ImageGrid4
          images={images}
          alt={title}
          placeholderLabel={imagePlaceholderLabel}
        />

        {/* Navigation Actions */}
        <div className="flex flex-col sm:flex-row gap-2">
          <Button
            asChild
            variant="outline"
            size="sm"
            className="flex-1"
          >
            <Link href={getHref(deliverablesHref)}>
              <Eye className="mr-2 w-4 h-4" />
              {seeInDeliverablesLabel}
            </Link>
          </Button>
          <Button
            asChild
            variant="default"
            size="sm"
            className="flex-1"
          >
            <Link href={getHref(projectActivityHref)}>
              {viewDetailsLabel}
              <ArrowRight className="ml-2 w-4 h-4" />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default DeliverableIndexCard;
