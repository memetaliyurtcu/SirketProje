"use client";

import { type LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import ScrollReveal from "@/components/scroll-reveal";
import { cn } from "@/lib/utils";

interface ContactInfoItem {
  /** Icon for the contact item */
  icon: LucideIcon;
  /** Title/label for the contact item */
  title: string;
  /** Content text */
  content: string;
  /** Optional link (for email/phone) */
  link?: string;
}

interface ContactInfoSectionProps {
  /** Array of contact info items */
  items: ContactInfoItem[];
  /** Additional content to render after items (e.g., map embed) */
  children?: React.ReactNode;
  /** Layout direction */
  direction?: "vertical" | "horizontal";
  /** Additional CSS classes */
  className?: string;
}

export function ContactInfoSection({
  items,
  children,
  direction = "vertical",
  className,
}: ContactInfoSectionProps) {
  return (
    <ScrollReveal direction="right">
      <div
        className={cn(
          direction === "vertical" ? "space-y-6" : "grid gap-6",
          direction === "horizontal" && "md:grid-cols-2 lg:grid-cols-4",
          className
        )}
      >
        {items.map((info, index) => {
          const Icon = info.icon;
          return (
            <Card key={index} className="border-border/50">
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-medium text-foreground mb-1">
                      {info.title}
                    </h3>
                    {info.link ? (
                      <a
                        href={info.link}
                        className="text-muted-foreground hover:text-primary transition-colors whitespace-pre-line text-sm"
                      >
                        {info.content}
                      </a>
                    ) : (
                      <p className="text-muted-foreground whitespace-pre-line text-sm">
                        {info.content}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}

        {children}
      </div>
    </ScrollReveal>
  );
}

export default ContactInfoSection;
