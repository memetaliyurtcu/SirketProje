import Image from "next/image";
import { cn } from "@/lib/utils";

const CC_VARIANTS = {
  by: {
    src: "/CC/csm_by_de9762d606.png",
    label: "CC BY",
    url: "https://creativecommons.org/licenses/by/4.0/",
  },
  "by-nc": {
    src: "/CC/csm_by-nc_a1769b7173.png",
    label: "CC BY-NC",
    url: "https://creativecommons.org/licenses/by-nc/4.0/",
  },
  "by-nc-nd": {
    src: "/CC/csm_by-nc-nd_aacedb41c0.png",
    label: "CC BY-NC-ND",
    url: "https://creativecommons.org/licenses/by-nc-nd/4.0/",
  },
  "by-nc-sa": {
    src: "/CC/csm_by-nc-sa_e841292d65.png",
    label: "CC BY-NC-SA",
    url: "https://creativecommons.org/licenses/by-nc-sa/4.0/",
  },
  "by-nd": {
    src: "/CC/csm_by-nd_e0c5fc24cb.png",
    label: "CC BY-ND",
    url: "https://creativecommons.org/licenses/by-nd/4.0/",
  },
  "by-sa": {
    src: "/CC/csm_by-sa_6d0bb4bb5e.png",
    label: "CC BY-SA",
    url: "https://creativecommons.org/licenses/by-sa/4.0/",
  },
} as const;

export type CCVariant = keyof typeof CC_VARIANTS;

interface CCLicenseBadgeProps {
  variant: CCVariant;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  className?: string;
}

const SIZES = {
  sm: { width: 80, height: 28 },
  md: { width: 120, height: 42 },
  lg: { width: 160, height: 56 },
};

export function CCLicenseBadge({
  variant,
  size = "md",
  showLabel = false,
  className,
}: CCLicenseBadgeProps) {
  const config = CC_VARIANTS[variant];
  const dimensions = SIZES[size];

  return (
    <a
      href={config.url}
      target="_blank"
      rel="noopener noreferrer license"
      className={cn(
        "inline-flex items-center gap-2 hover:opacity-80 transition-opacity",
        className
      )}
      aria-label={config.label}
    >
      <Image
        src={config.src}
        alt={config.label}
        width={dimensions.width}
        height={dimensions.height}
        className="object-contain"
      />
      {showLabel && (
        <span className="text-muted-foreground text-xs font-medium">
          {config.label}
        </span>
      )}
    </a>
  );
}

export { CC_VARIANTS };
