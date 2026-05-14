import ScrollReveal from "@/components/scroll-reveal";
import Counter from "@/components/counter";
import { cn } from "@/lib/utils";

interface StatItem {
  /** Display label for the stat */
  label: string;
  /** Numeric value to animate */
  value: number;
  /** Optional suffix (e.g., "+", "%") */
  suffix?: string;
  /** Optional prefix (e.g., "$") */
  prefix?: string;
}

interface StatsSectionProps {
  /** Array of stats to display */
  stats: StatItem[];
  /** Number of columns on different screen sizes */
  columns?: 2 | 3 | 4;
  /** Add muted background */
  withBackground?: boolean;
  /** Vertical padding variant */
  padding?: "sm" | "md" | "lg";
  /** Additional CSS classes */
  className?: string;
}

export function StatsSection({
  stats,
  columns = 4,
  withBackground = true,
  padding = "md",
  className,
}: StatsSectionProps) {
  const paddingClasses = {
    sm: "py-12",
    md: "py-20",
    lg: "py-24",
  };

  const gridClasses = {
    2: "grid-cols-2",
    3: "grid-cols-2 md:grid-cols-3",
    4: "grid-cols-2 md:grid-cols-4",
  };

  return (
    <section
      className={cn(
        paddingClasses[padding],
        withBackground && "bg-muted/30",
        className
      )}
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className={cn("grid gap-8", gridClasses[columns])}>
          {stats.map((stat, index) => (
            <ScrollReveal key={stat.label} delay={index * 0.1}>
              <div className="text-center">
                <div className="text-4xl md:text-5xl font-bold text-primary mb-2">
                  {stat.prefix}
                  <Counter value={stat.value} />
                  {stat.suffix}
                </div>
                <div className="text-muted-foreground font-medium">
                  {stat.label}
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export default StatsSection;
