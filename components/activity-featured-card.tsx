import Link from "next/link";
import { SafeImage } from "@/components/safe-image";
import { format, isValid } from "date-fns";
import { Calendar, MapPin, ArrowRight, Beaker, ImageOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Image from "next/image";
import { getLocale } from "next-intl/server";

export interface ActivityFeaturedCardProps {
    title: string;
    description: string;
    href: string;
    images: (string | null | undefined)[]; // Supports up to 4 images
    i18n?: {
        viewDetails: string;
    };
    badge?: React.ReactNode;
}

export async function ActivityFeaturedCard({
    title,
    description,
    href,
    images = [],
    i18n = { viewDetails: "View details" },
    badge,
}: ActivityFeaturedCardProps) {
    const locale = await getLocale();
    const gridSlots = [0, 1, 2, 3];

    const getHref = (href: string) => {
        if (href.startsWith("http") || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
            return href;
        }
        return `/${locale}${href}`;
    };

    return (
        <Card className="h-full flex flex-col overflow-hidden group hover:shadow-lg transition-shadow duration-300 relative">
            {/* Badge Overlay */}
            {badge && (
                <div className="absolute top-4 right-4 z-20">
                    {badge}
                </div>
            )}

            {/* Dynamic Image Grid */}
            {(() => {
                const validImages = images.filter(img => !!img);
                const imageCount = validImages.length;

                if (imageCount === 0) {
                    return (
                        <div className="w-full aspect-4/3 flex items-center justify-center bg-gradient-to-br from-primary/5 to-primary/10">
                            <img src="/branding/logo-transparent.png" alt="Project Logo" className="w-20 h-20 object-contain opacity-25" />
                        </div>
                    );
                }

                const gridSlots = Array.from({ length: Math.min(4, imageCount) }, (_, i) => i);

                return (
                    <div className="w-full grid grid-cols-2 grid-rows-2 gap-px bg-muted aspect-4/3">
                        {gridSlots.map((index) => {
                            const imageSrc = validImages[index];
                            let spanClasses = "";

                            if (imageCount === 1) {
                                spanClasses = "col-span-2 row-span-2";
                            } else if (imageCount === 2) {
                                spanClasses = "row-span-2";
                            } else if (imageCount === 3 && index === 2) {
                                spanClasses = "col-span-2";
                            }

                            return (
                                <div
                                    key={index}
                                    className={`relative w-full h-full bg-muted/50 overflow-hidden ${spanClasses}`}
                                >
                                    {imageSrc ? (
                                        <Image
                                            src={imageSrc}
                                            alt={`${title} preview ${index + 1}`}
                                            fill
                                            className="object-cover transition-transform duration-500 group-hover:scale-105"
                                            sizes="(max-width: 768px) 50vw, 33vw"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/5 to-primary/10">
                                            <img src="/branding/logo-transparent.png" alt="Project Logo" className="w-10 h-10 object-contain opacity-25" />
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                );
            })()}

            <CardHeader className="pb-2">
                <CardTitle className="text-xl font-bold line-clamp-1 text-foreground/90">
                    {title}
                </CardTitle>
            </CardHeader>

            <CardContent className="grow">
                <p className="text-muted-foreground text-sm line-clamp-3">
                    {description}
                </p>
            </CardContent>

            <CardFooter className="pt-0">
                <Button asChild variant="outline" className="w-full group/btn">
                    <Link href={getHref(href)}>
                        {i18n.viewDetails}
                        <ArrowRight className="ml-2 w-4 h-4 transition-transform group-hover/btn:translate-x-1" />
                    </Link>
                </Button>
            </CardFooter>
        </Card>
    );
}
