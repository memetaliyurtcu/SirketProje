import Link from "next/link";
import { FeaturedActivity } from "@/types/featured-activities";
import { ImageGrid4 } from "./image-grid-4";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { getTranslations, getLocale } from "next-intl/server";

interface FeaturedActivityCardProps {
  activity: FeaturedActivity;
}

export async function FeaturedActivityCard({ activity }: FeaturedActivityCardProps) {
  const t = await getTranslations("Common");
  const locale = await getLocale();

  const getHref = (href: string) => {
    if (href.startsWith("http") || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
      return href;
    }
    return `/${locale}${href}`;
  };

  // Create a localized "View Details" label or fallback
  const viewDetailsLabel = "View details";

  return (
    <Card className="flex flex-col h-full overflow-hidden hover:shadow-lg transition-shadow duration-300 border-muted/60">
      {/* 2x2 Image Grid Area */}
      <div className="p-0">
        <ImageGrid4 images={activity.images} title={activity.title} />
      </div>

      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-xl font-bold line-clamp-1 text-foreground/90">
            {activity.title}
          </CardTitle>
          {activity.badge && (
            <span className="text-[10px] font-semibold bg-primary/10 text-primary px-2 py-0.5 rounded-full whitespace-nowrap uppercase tracking-wider">
              {activity.badge}
            </span>
          )}
        </div>
      </CardHeader>

      <CardContent className="grow pb-4">
        <CardDescription className="line-clamp-3 text-sm leading-relaxed">
          {activity.description}
        </CardDescription>
      </CardContent>

      <CardFooter className="pt-0">
        <Button asChild variant="outline" size="sm" className="w-full group hover:bg-primary hover:text-primary-foreground transition-all">
          <Link href={getHref(activity.href)}>
            {viewDetailsLabel}
            <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
