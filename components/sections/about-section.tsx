import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import ScrollReveal from "@/components/scroll-reveal";
import { SafeImage } from "@/components/safe-image";
import { cn } from "@/lib/utils";
import { getLocale } from "next-intl/server";

interface AboutSectionProps {
  /** Section label text */
  label?: string;
  /** Section title */
  title: string;
  /** Array of paragraphs to display */
  paragraphs: string[];
  /** Image source URL */
  imageSrc: string;
  /** Image alt text */
  imageAlt: string;
  /** CTA button label */
  ctaLabel?: string;
  /** CTA button href */
  ctaHref?: string;
  /** Reverse the layout (image on left) */
  reversed?: boolean;
  /** Section ID for anchor links */
  id?: string;
  /** Additional CSS classes */
  className?: string;
}

export async function AboutSection({
  label,
  title,
  paragraphs,
  imageSrc,
  imageAlt,
  ctaLabel,
  ctaHref,
  reversed = false,
  id,
  className,
}: AboutSectionProps) {
  const locale = await getLocale();

  const getHref = (href: string) => {
    if (
      href.startsWith("http") ||
      href.startsWith("#") ||
      href.startsWith("mailto:") ||
      href.startsWith("tel:")
    ) {
      return href;
    }
    return `/${locale}${href}`;
  };

  return (
    <section id={id} className={cn("py-24", className)}>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Image - conditionally ordered */}
          <ScrollReveal direction={reversed ? "right" : "left"}>
            <div
              className={cn(
                "relative aspect-4/3 rounded-2xl overflow-hidden bg-gradient-to-br from-primary/5 to-primary/10",
                reversed && "lg:order-2",
              )}
            >
              <SafeImage
                src={imageSrc}
                alt={imageAlt}
                fill
                className="object-contain"
              />
            </div>
          </ScrollReveal>

          {/* Content */}
          <ScrollReveal direction={reversed ? "left" : "right"}>
            <div className={cn(reversed && "lg:order-1")}>
              {label && (
                <span className="text-primary font-medium mb-4 block">
                  {label}
                </span>
              )}
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-6">
                {title}
              </h2>
              <div className="space-y-4">
                {paragraphs.map((paragraph, index) => (
                  <p
                    key={index}
                    className="text-muted-foreground leading-relaxed"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
              {ctaLabel && ctaHref && (
                <Button asChild className="mt-8">
                  <Link href={getHref(ctaHref)}>
                    {ctaLabel}
                    <ArrowRight className="ml-2 w-4 h-4" />
                  </Link>
                </Button>
              )}
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}

export default AboutSection;
