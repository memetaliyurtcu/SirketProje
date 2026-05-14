"use client";

import Image from "next/image";
import { WipPlaceholder } from "@/components/wip/wip-placeholder";
import { cn } from "@/lib/utils";

interface ImageGrid4Props {
  /** Array of image URLs (max 4 will be shown) */
  images: string[];
  /** Alt text for images */
  alt?: string;
  /** Placeholder label for missing images */
  placeholderLabel?: string;
  /** Additional CSS classes */
  className?: string;
}

/**
 * A 2x2 image grid that always renders 4 tiles.
 * Missing images are replaced with WipPlaceholder tiles.
 */
export function ImageGrid4({
  images,
  alt = "Preview image",
  placeholderLabel = "Asset pending",
  className,
}: ImageGrid4Props) {
  // Always render 4 tiles
  const tiles = Array.from({ length: 4 }, (_, i) => images[i] || null);

  return (
    <div className={cn("grid grid-cols-2 gap-2", className)}>
      {tiles.map((image, index) => (
        <div
          key={index}
          className="aspect-square relative rounded-lg overflow-hidden bg-muted/50"
        >
          {image ? (
            <Image
              src={image}
              alt={`${alt} ${index + 1}`}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 50vw, 25vw"
            />
          ) : (
            <WipPlaceholder
              label={placeholderLabel}
              className="h-full"
            />
          )}
        </div>
      ))}
    </div>
  );
}

export default ImageGrid4;
