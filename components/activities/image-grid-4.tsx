import Image from "next/image";
import { FeaturedActivityImage } from "@/types/featured-activities";
import { WipPlaceholder } from "@/components/wip/wip-placeholder";
import { cn } from "@/lib/utils";

interface ImageGrid4Props {
  images: FeaturedActivityImage[];
  title: string; // Used for alt text context
  className?: string;
}

export function ImageGrid4({ images, title, className }: ImageGrid4Props) {
  // Ensure exactly 4 slots. Fill missing slots with null.
  const slots = [...images, null, null, null, null].slice(0, 4);

  return (
    <div className={cn("grid grid-cols-2 grid-rows-2 gap-px bg-border rounded-lg overflow-hidden aspect-[4/3]", className)}>
      {slots.map((image, index) => (
        <div key={index} className="relative w-full h-full min-h-0 overflow-hidden">
          {image?.src ? (
            <Image
              src={image.src}
              alt={image.alt || `${title} image ${index + 1}`}
              fill
              className="object-cover hover:scale-105 transition-transform duration-500"
              sizes="(max-width: 768px) 50vw, 25vw"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/5 to-primary/10">
              <img src="/branding/logo-transparent.png" alt="Project Logo" className="w-10 h-10 object-contain opacity-25" />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
