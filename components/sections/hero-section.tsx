import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import SplitText from "@/components/split-text";
import BlurText from "@/components/blur-text";
import FadeContent from "@/components/fade-content";
import GradientBackground from "@/components/gradient-background";
import ScrollIndicator from "@/components/scroll-indicator";
import { cn } from "@/lib/utils";
import { getLocale } from "next-intl/server";

interface HeroAction {
  label: string;
  href: string;
  variant?: "default" | "outline" | "secondary";
}

interface HeroSectionProps {
  /** Small tag text above the title */
  tag?: string;
  /** Main hero title */
  title: string;
  /** Hero subtitle/description */
  subtitle?: string;
  /** Background image URL */
  backgroundImage?: string;
  /** Action buttons */
  actions?: HeroAction[];
  /** Show scroll indicator at bottom */
  showScrollIndicator?: boolean;
  /** Layout variant */
  variant?: "default" | "compact" | "fullscreen";
  /** Gradient colors for background effect */
  gradientColors?: string[];
  /** Children for additional content (e.g., logo, stats) */
  children?: React.ReactNode;
  /** Additional CSS classes */
  className?: string;
}

export async function HeroSection({
  tag,
  title,
  subtitle,
  backgroundImage,
  actions = [],
  showScrollIndicator = false,
  variant = "default",
  gradientColors,
  children,
  className,
}: HeroSectionProps) {
  const locale = await getLocale();

  const getHref = (href: string) => {
    if (href.startsWith("http") || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
      return href;
    }
    return `/${locale}${href}`;
  };

  const variantClasses = {
    default: "py-24 md:py-32",
    compact: "py-16 md:py-24",
    fullscreen: "min-h-[90vh]",
  };

  return (
    <section
      className={cn(
        "relative flex items-center justify-center overflow-hidden text-center",
        variantClasses[variant],
        className
      )}
    >
      {/* Gradient Background Effect */}
      {gradientColors && (
        <GradientBackground colors={gradientColors} className="opacity-20" />
      )}

      {/* Background Image */}
      {backgroundImage && (
        <div className="absolute inset-0">
          <Image
            src={backgroundImage}
            alt=""
            fill
            className="object-cover opacity-20"
            priority
          />
          <div className="absolute inset-0 bg-linear-to-b from-background/50 via-background/70 to-background" />
          <div className="absolute inset-0 backdrop-blur-sm" />
        </div>
      )}

      {/* No background - just muted */}
      {!backgroundImage && !gradientColors && (
        <div className="absolute inset-0 bg-muted/30" />
      )}

      {/* Content */}
      <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center">
        {/* Additional children (e.g., logo) */}
        {children}

        {/* Tag */}
        {tag && (
          <FadeContent delay={0.1} direction="up">
            <span className="inline-block px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
              {tag}
            </span>
          </FadeContent>
        )}

        {/* Title */}
        <SplitText
          text={title}
          className="text-4xl md:text-6xl font-bold text-foreground mb-6"
          splitType="chars"
          delay={0.2}
        />

        {/* Subtitle */}
        {subtitle && (
          <BlurText
            text={subtitle}
            className="text-xl text-muted-foreground max-w-3xl mb-8"
            delay={0.4}
          />
        )}

        {/* Actions */}
        {actions.length > 0 && (
          <FadeContent delay={0.6} direction="up">
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {actions.map((action, index) => (
                <div key={index} className="inline-flex">
                  <Button
                    asChild
                    size="lg"
                    variant={action.variant || "default"}
                    className="text-base"
                  >
                    <Link href={getHref(action.href)}>
                      {action.label}
                      {action.variant !== "secondary" && (
                        <ArrowRight className="ml-2 w-5 h-5" />
                      )}
                    </Link>
                  </Button>
                </div>
              ))}
            </div>
          </FadeContent>
        )}
      </div>

      {/* Scroll Indicator */}
      {showScrollIndicator && <ScrollIndicator />}
    </section>
  );
}

export default HeroSection;
