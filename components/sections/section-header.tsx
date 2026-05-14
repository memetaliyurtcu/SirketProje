"use client";

import { cn } from "@/lib/utils";
import ScrollReveal from "@/components/scroll-reveal";

interface SectionHeaderProps {
  /** Small label text above the title (e.g., "Our Mission") */
  label?: string;
  /** Main section title */
  title: string;
  /** Optional description text below the title */
  description?: string;
  /** Center align the header (default: true) */
  centered?: boolean;
  /** Additional CSS classes */
  className?: string;
  /** Wrap in ScrollReveal animation */
  animated?: boolean;
}

export function SectionHeader({
  label,
  title,
  description,
  centered = true,
  className,
  animated = true,
}: SectionHeaderProps) {
  const content = (
    <div className={cn(centered && "text-center", "mb-12", className)}>
      {label && (
        <span className="text-primary font-medium mb-4 block">{label}</span>
      )}
      <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
        {title}
      </h2>
      {description && (
        <p className={cn(
          "text-muted-foreground",
          centered && "max-w-2xl mx-auto"
        )}>
          {description}
        </p>
      )}
    </div>
  );

  if (animated) {
    return <ScrollReveal>{content}</ScrollReveal>;
  }

  return content;
}

export default SectionHeader;
