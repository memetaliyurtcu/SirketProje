import { Target, type LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import ScrollReveal from "@/components/scroll-reveal";
import AnimatedCard from "@/components/animated-card";
import { SectionHeader } from "./section-header";
import { cn } from "@/lib/utils";

interface Objective {
  /** Optional ID for the objective */
  id?: number | string;
  /** Objective title */
  title: string;
  /** Objective description */
  description: string;
  /** Optional icon (defaults to Target) */
  icon?: LucideIcon;
}

interface ObjectivesSectionProps {
  /** Section label text */
  label?: string;
  /** Section title */
  title: string;
  /** Section description */
  description?: string;
  /** Array of objectives */
  objectives: Objective[];
  /** Layout variant */
  variant?: "grid" | "list";
  /** Number of columns for grid variant */
  columns?: 2 | 3;
  /** Show numbered badges instead of icons */
  numbered?: boolean;
  /** Add muted background */
  withBackground?: boolean;
  /** Section ID for anchor links */
  id?: string;
  /** Additional CSS classes */
  className?: string;
}

export function ObjectivesSection({
  label,
  title,
  description,
  objectives,
  variant = "grid",
  columns = 3,
  numbered = false,
  withBackground = true,
  id,
  className,
}: ObjectivesSectionProps) {
  const gridClasses = {
    2: "md:grid-cols-2",
    3: "md:grid-cols-2 lg:grid-cols-3",
  };

  if (variant === "list") {
    return (
      <section
        id={id}
        className={cn("py-20", withBackground && "bg-muted/30", className)}
      >
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader label={label} title={title} description={description} />

          <div className="space-y-6 max-w-4xl mx-auto">
            {objectives.map((objective, index) => {
              const Icon = objective.icon || Target;
              return (
                <ScrollReveal key={objective.id || index} delay={index * 0.1}>
                  <Card className="border-border/50 hover:border-primary/30 transition-colors">
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                          {numbered ? (
                            <span className="text-primary font-bold">
                              {objective.id || index + 1}
                            </span>
                          ) : (
                            <Icon className="w-5 h-5 text-primary" />
                          )}
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg text-foreground mb-2">
                            {objective.title}
                          </h3>
                          <p className="text-muted-foreground">
                            {objective.description}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  // Grid variant
  return (
    <section
      id={id}
      className={cn("py-20", withBackground && "bg-muted/30", className)}
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader label={label} title={title} description={description} />

        <div className={cn("grid gap-6", gridClasses[columns])}>
          {objectives.map((objective, index) => {
            const Icon = objective.icon || Target;
            return (
              <ScrollReveal key={objective.id || index} delay={index * 0.1}>
                <AnimatedCard className="h-full">
                  <Card className="h-full border-border/50 hover:border-primary/30 transition-colors">
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          {numbered ? (
                            <span className="text-primary font-bold text-sm">
                              {objective.id || index + 1}
                            </span>
                          ) : (
                            <Icon className="w-5 h-5 text-primary" />
                          )}
                        </div>
                        <div>
                          <h3 className="font-semibold text-foreground mb-2">
                            {objective.title}
                          </h3>
                          <p className="text-muted-foreground text-sm">
                            {objective.description}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </AnimatedCard>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default ObjectivesSection;
