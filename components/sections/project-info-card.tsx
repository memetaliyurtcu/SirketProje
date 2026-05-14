"use client";

import { ReactNode } from "react";
import { Hash, Info, Calendar, Globe, Users, type LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import ScrollReveal from "@/components/scroll-reveal";
import { SectionHeader } from "./section-header";
import { cn } from "@/lib/utils";

interface ProjectInfoItem {
  /** Icon for the info item */
  icon: ReactNode;
  /** Label for the info item */
  label: string;
  /** Value for the info item */
  value: string | string[];
}

interface ProjectInfoCardProps {
  /** Section label text */
  label?: string;
  /** Section title */
  title: string;
  /** Array of info items to display */
  items: ProjectInfoItem[];
  /** Number of columns (1 or 2) */
  columns?: 1 | 2;
  /** Add muted background */
  withBackground?: boolean;
  /** Section ID for anchor links */
  id?: string;
  /** Additional CSS classes */
  className?: string;
}

export function ProjectInfoCard({
  label,
  title,
  items,
  columns = 2,
  withBackground = false,
  id,
  className,
}: ProjectInfoCardProps) {
  // Split items into columns for 2-column layout
  const midpoint = Math.ceil(items.length / 2);
  const leftItems = items.slice(0, midpoint);
  const rightItems = items.slice(midpoint);

  return (
    <section
      id={id}
      className={cn("py-20", withBackground && "bg-muted/30", className)}
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="max-w-4xl mx-auto">
            <SectionHeader label={label} title={title} />

            <Card className="border-border/50">
              <CardContent className="p-6 md:p-8">
                {columns === 2 ? (
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      {leftItems.map((item, index) => (
                        <InfoItem key={index} {...item} />
                      ))}
                    </div>
                    <div className="space-y-4">
                      {rightItems.map((item, index) => (
                        <InfoItem key={index} {...item} />
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {items.map((item, index) => (
                      <InfoItem key={index} {...item} />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}

function InfoItem({ icon, label, value }: ProjectInfoItem) {
  const displayValue = Array.isArray(value) ? value.join(", ") : value;

  return (
    <div>
      <div className="flex items-center gap-2 text-primary font-medium mb-1">
        {icon}
        {label}
      </div>
      <p className="text-foreground">{displayValue}</p>
    </div>
  );
}

export default ProjectInfoCard;
