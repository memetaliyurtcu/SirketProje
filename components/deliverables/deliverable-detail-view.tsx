import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { UnderDevelopmentBadge } from "@/components/wip/under-development-badge";
import { getDeliverableById } from "@/lib/deliverables-config";
import Image from "next/image";
import { WipPlaceholder } from "@/components/wip/wip-placeholder";

interface DeliverableDetailViewProps {
  id: string;
  locale: string;
}

export async function DeliverableDetailView({
  id,
  locale,
}: DeliverableDetailViewProps) {
  const t = await getTranslations({ locale });
  const tCTA = await getTranslations({ locale , namespace: "Deliverables"});
  const item = getDeliverableById(id);

  if (!item) {
    notFound();
  }

  const title = t(item.titleKey);
  const description = t(item.descKey);
  const hasImages = item.images && item.images.length > 0;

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
    <div className="min-h-screen pb-16">
      <PageHeader
        title={title}
        description={description}
        backLinkHref="/deliverables"
        backLinkText={tCTA("cta.backToDeliverables") || "Back to Deliverables"}
        badgeText={item.isWip ? tCTA("underDevelopment") : undefined}
      />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 -mt-8">
        <div className="bg-card border border-border/50 rounded-xl shadow-lg p-6 md:p-10 space-y-10">
          {/* Main Info */}
          <div className="flex flex-col md:flex-row gap-8 items-start">
            <div className="flex-1 space-y-6">
              <div>
                <h3 className="text-xl font-semibold mb-3">Overview</h3>
                <p className="text-muted-foreground leading-relaxed">
                  {description}
                </p>
              </div>

              {item.tags && item.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {item.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-3 py-1 bg-muted rounded-full text-xs font-medium text-muted-foreground uppercase tracking-wider"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Sidebar / Actions */}
            <div className="w-full md:w-80 shrink-0 space-y-4">
              {item.isWip && (
                <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                  <UnderDevelopmentBadge
                    label={tCTA("underDevelopment")}
                    size="sm"
                    variant="outline"
                    className="mb-2"
                  />
                  <p className="text-xs text-muted-foreground">
                    This deliverable is currently being worked on. Check back
                    later for updates.
                  </p>
                </div>
              )}

              <Button className="w-full" asChild>
                <Link href={getHref(item.projectActivityHref)}>
                  {tCTA("cta.viewDetails") || "View Project Activity"}
                  <ExternalLink className="ml-2 w-4 h-4" />
                </Link>
              </Button>
            </div>
          </div>

          {/* Gallery */}
          <div>
            <h3 className="text-xl font-semibold mb-6">Gallery</h3>
            {hasImages ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {item.images.map((img, idx) => (
                  <div
                    key={idx}
                    className="aspect-video relative rounded-lg overflow-hidden bg-muted"
                  >
                    <Image
                      src={img}
                      alt={`${title} screenshot ${idx + 1}`}
                      fill
                      className="object-cover hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <WipPlaceholder
                  label="Gallery images pending"
                  className="h-48"
                />
                <WipPlaceholder className="h-48 hidden md:flex" />
                <WipPlaceholder className="h-48 hidden md:flex" />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
