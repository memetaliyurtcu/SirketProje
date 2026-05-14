import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import ScrollReveal from "@/components/scroll-reveal";
import { ThemeAwareLogo } from "@/components/theme-aware-logo";
import { SectionHeader } from "./section-header";
import { cn } from "@/lib/utils";
import { getLocale } from "next-intl/server";

interface Partner {
  id: string;
  name: string;
  logoPath?: string;
  logoPathLight?: string;
  logoPathDark?: string;
  website?: string;
}

interface PartnersLogoRowProps {
  /** Section label text */
  label?: string;
  /** Section title */
  title?: string;
  /** Section description */
  description?: string;
  /** Array of partner objects */
  partners: Partner[];
  /** Maximum number of partners to show */
  maxVisible?: number;
  /** Link to view all partners */
  viewAllHref?: string;
  /** Label for view all button */
  viewAllLabel?: string;
  /** Logo size variant */
  logoSize?: "sm" | "md" | "lg";
  /** Add muted background */
  withBackground?: boolean;
  /** Additional CSS classes */
  className?: string;
}

export async function PartnersLogoRow({
  label,
  title,
  description,
  partners,
  maxVisible = 6,
  viewAllHref,
  viewAllLabel = "View All Partners",
  logoSize = "md",
  withBackground = true,
  className,
}: PartnersLogoRowProps) {
  const locale = await getLocale();

  const getHref = (href: string) => {
    if (href.startsWith("http") || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
      return href;
    }
    return `/${locale}${href}`;
  };

  const displayedPartners = partners.slice(0, maxVisible);

  const logoSizeClasses = {
    sm: "w-32 h-20",
    md: "w-60 h-40",
    lg: "w-80 h-48",
  };

  const logoImageSizes = {
    sm: { width: 150, height: 100 },
    md: { width: 350, height: 175 },
    lg: { width: 450, height: 250 },
  };

  return (
    <section className={cn("py-24", withBackground && "bg-muted/30", className)}>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {(label || title) && (
          <SectionHeader
            label={label}
            title={title || ""}
            description={description}
          />
        )}

        {displayedPartners.length > 0 ? (
          <div className="flex flex-wrap justify-center items-center gap-10 md:gap-16">
            {displayedPartners.map((partner, index) => (
              <ScrollReveal key={partner.id} delay={index * 0.05}>
                <Link href={partner.website || "#"} target="_blank">
                  <div
                    className={cn(
                      "flex items-center justify-center grayscale hover:grayscale-0 transition-all opacity-60 hover:opacity-100",
                      logoSizeClasses[logoSize]
                    )}
                  >
                    <ThemeAwareLogo
                      logoPathLight={partner.logoPathLight}
                      logoPathDark={partner.logoPathDark}
                      logoPath={partner.logoPath}
                      alt={partner.name}
                      width={logoImageSizes[logoSize].width}
                      height={logoImageSizes[logoSize].height}
                      className="object-contain w-full h-full"
                    />
                  </div>
                </Link>
              </ScrollReveal>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            Partners will be displayed here.
          </div>
        )}

        {viewAllHref && (
          <div className="text-center mt-10">
            <Button asChild variant="outline">
              <Link href={getHref(viewAllHref)}>
                {viewAllLabel}
                <ArrowRight className="ml-2 w-4 h-4" />
              </Link>
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}

export default PartnersLogoRow;
