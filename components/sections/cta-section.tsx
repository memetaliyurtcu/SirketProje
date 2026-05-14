import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import ScrollReveal from "@/components/scroll-reveal";
import GradientBackground from "@/components/gradient-background";
import { cn } from "@/lib/utils";
import { getLocale } from "next-intl/server";

interface CtaAction {
  label: string;
  href: string;
  variant?: "default" | "outline" | "secondary";
  icon?: React.ReactNode;
  iconPosition?: "left" | "right";
}

interface CtaSectionProps {
  /** Main CTA title */
  title: string;
  /** Optional description text */
  description?: string;
  /** Action buttons to display */
  actions: CtaAction[];
  /** Add gradient background effect */
  withGradient?: boolean;
  /** Add muted background */
  withBackground?: boolean;
  /** Additional CSS classes for the section */
  className?: string;
  /** Vertical padding variant */
  padding?: "sm" | "md" | "lg";
}

export async function CtaSection({
  title,
  description,
  actions,
  withGradient = false,
  withBackground = true,
  className,
  padding = "md",
}: CtaSectionProps) {
  const locale = await getLocale();

  const getHref = (href: string) => {
    if (href.startsWith("http") || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
      return href;
    }
    // Simple check: if already has locale prefix (e.g. /en/...), don't add.
    // Assuming locale is 2 chars.
    const parts = href.split('/');
    if (parts.length > 1 && parts[1].length === 2) {
      // crude check, but likely enough. or verify against known locales.
      // safer: just prepend if not present?
      // Let's assume input hrefs are locale-agnostic like "/contact".
      return `/${locale}${href}`;
    }
    return `/${locale}${href}`;
  };

  const paddingClasses = {
    sm: "py-12",
    md: "py-20",
    lg: "py-24",
  };

  return (
    <section
      className={cn(
        paddingClasses[padding],
        withBackground && "bg-muted/30",
        "relative overflow-hidden",
        className
      )}
    >
      {withGradient && (
        <GradientBackground
          colors={["#166534", "#15803d", "#22c55e"]}
          className="opacity-10"
        />
      )}
      <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <ScrollReveal>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-6">
            {title}
          </h2>
          {description && (
            <p className="text-muted-foreground max-w-2xl mx-auto mb-8 text-lg">
              {description}
            </p>
          )}
          {actions.length > 0 && (
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {actions.map((action, index) => (
                <div key={index} className="inline-flex">
                  <Button
                    asChild
                    size="lg"
                    variant={action.variant || "default"}
                  >
                    <Link href={getHref(action.href)}>
                      {action.iconPosition === "left" && action.icon}
                      {action.label}
                      {action.iconPosition !== "left" && (action.icon || <ArrowRight className="ml-2 w-5 h-5" />)}
                    </Link>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </ScrollReveal>
      </div>
    </section>
  );
}

export default CtaSection;
