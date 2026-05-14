import Link from "next/link"
import { ArrowLeft, Home, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getLocale, getTranslations } from "next-intl/server"
import SplitText from "@/components/split-text"
import FadeContent from "@/components/fade-content"

export default async function NotFound() {
  const locale = await getLocale()
  const t = await getTranslations("NotFound")

  return (
    <div className="min-h-screen flex flex-col">
      {/* 404 Section */}
      <section className="flex-1 flex items-center justify-center py-24 md:py-32 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center flex flex-col items-center max-w-2xl mx-auto">
            {/* Large 404 Display */}
            <FadeContent delay={0.1} direction="up">
              <div className="relative mb-8 opacity-20">
                <div className="text-9xl md:text-[180px] font-black text-primary select-none">
                  404
                </div>
                <div className="absolute inset-4 flex items-center justify-center">
                  <Search className="w-24 h-36 md:w-32 md:h-60 text-primary" />
                </div>
              </div>
            </FadeContent>

            {/* Heading */}
            <SplitText
              text={t("title") || "Page Not Found"}
              className="text-4xl md:text-5xl font-bold text-foreground mb-4"
              splitType="chars"
              delay={0.2}
            />

            {/* Description */}
            <FadeContent delay={0.3} direction="up">
              <p className="text-lg text-muted-foreground mb-8 max-w-lg">
                {t("description") || "The page you're looking for doesn't exist. It might have been moved, deleted, or the URL might be incorrect."}
              </p>
            </FadeContent>

            {/* Action Buttons */}
            <FadeContent delay={0.4} direction="up" className="flex gap-4 flex-wrap justify-center">
              <Button asChild size="lg">
                <Link href={`/${locale}`} className="gap-2">
                  <Home className="w-4 h-4" />
                  {t("goHome") || "Go Home"}
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href={`/${locale}/project-activity`} className="gap-2">
                  <ArrowLeft className="w-4 h-4" />
                  {t("goBack") || "Go Back"}
                </Link>
              </Button>
            </FadeContent>

            {/* Helpful Links */}
            <FadeContent delay={0.5} direction="up">
              <div className="mt-16 pt-8 border-t border-border/50">
                <p className="text-sm text-muted-foreground mb-4">
                  {t("helpfulLinks") || "Helpful links:"}
                </p>
                <div className="flex gap-6 justify-center flex-wrap">
                  <Link href={`/${locale}`} className="text-sm text-primary hover:text-primary/80 transition-colors">
                    {t("homePage") || "Home"}
                  </Link>
                  <Link href={`/${locale}/our-project`} className="text-sm text-primary hover:text-primary/80 transition-colors">
                    {t("aboutProject") || "About Project"}
                  </Link>
                  <Link href={`/${locale}/downloads`} className="text-sm text-primary hover:text-primary/80 transition-colors">
                    {t("downloads") || "Downloads"}
                  </Link>
                  <Link href={`/${locale}/contact`} className="text-sm text-primary hover:text-primary/80 transition-colors">
                    {t("contact") || "Contact"}
                  </Link>
                </div>
              </div>
            </FadeContent>
          </div>
        </div>
      </section>
    </div>
  )
}
