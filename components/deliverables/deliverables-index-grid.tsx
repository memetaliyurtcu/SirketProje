"use client";

import { type LucideIcon } from "lucide-react";
import ScrollReveal from "@/components/scroll-reveal";
import { DeliverableIndexCard } from "./deliverable-index-card";
import { cn } from "@/lib/utils";

interface DeliverableItem {
  id: string;
  title: string;
  description: string;
  iconName: string;
  images: string[];
  deliverablesHref: string;
  projectActivityHref: string;
  isWip?: boolean;
}

interface DeliverablesIndexGridProps {
  /** Array of deliverable items to display */
  items: DeliverableItem[];
  /** CTA labels */
  seeInDeliverablesLabel?: string;
  viewDetailsLabel?: string;
  wipLabel?: string;
  imagePlaceholderLabel?: string;
  /** Additional CSS classes */
  className?: string;
}

/**
 * Responsive grid layout for deliverable index cards.
 * 1 column on mobile, 2 on md, 3 on lg.
 */
export function DeliverablesIndexGrid({
  items,
  seeInDeliverablesLabel,
  viewDetailsLabel,
  wipLabel,
  imagePlaceholderLabel,
  className,
}: DeliverablesIndexGridProps) {
  return (
    <div className={cn(
      "grid gap-6 md:grid-cols-2 lg:grid-cols-3",
      className
    )}>
      {items.map((item, index) => (
        <ScrollReveal key={item.id} delay={index * 0.05}>
          <DeliverableIndexCard
            title={item.title}
            description={item.description}
            iconName={item.iconName}
            images={item.images}
            deliverablesHref={item.deliverablesHref}
            projectActivityHref={item.projectActivityHref}
            seeInDeliverablesLabel={seeInDeliverablesLabel}
            viewDetailsLabel={viewDetailsLabel}
            isWip={item.isWip}
            wipLabel={wipLabel}
            imagePlaceholderLabel={imagePlaceholderLabel}
          />
        </ScrollReveal>
      ))}
    </div>
  );
}

export default DeliverablesIndexGrid;
