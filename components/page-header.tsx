import Link from "next/link"

import SplitText from "@/components/split-text"
import BlurText from "@/components/blur-text"
import FadeContent from "@/components/fade-content"
import { cn } from "@/lib/utils"

interface PageHeaderProps {
  title: string
  description: string
  badgeText?: string
  backLinkHref?: string
  backLinkText?: string
  className?: string
}

export function PageHeader({
  title,
  description,
  badgeText,
  backLinkHref,
  backLinkText,
  className,
}: PageHeaderProps) {
  return (
    <section className={cn(
      "relative py-24 md:py-32 bg-linear-to-b from-muted/50 to-background text-center flex items-center justify-center overflow-hidden",
      className
    )}>
      {/* Background Decorative Pattern */}
      <div className="absolute inset-0 opacity-[0.03] bg-[radial-gradient(#000000_1px,transparent_1px)] bg-size-[16px_16px] dark:bg-[radial-gradient(#ffffff_1px,transparent_1px)] pointer-events-none" />
      <div className="absolute inset-0 bg-linear-to-t from-background via-transparent to-transparent pointer-events-none" />
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center">
        <FadeContent delay={0.1} direction="up">
          {backLinkHref ? (
            <Link
              href={backLinkHref}
              className="inline-flex items-center text-primary hover:text-primary/80 text-sm font-medium mb-6"
            >
              {backLinkText || "← Back"}
            </Link>
          ) : badgeText ? (
            <span className="inline-block px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
              {badgeText}
            </span>
          ) : null}
        </FadeContent>

        <SplitText
          text={title}
          className="text-4xl md:text-6xl font-bold text-foreground mb-6"
          splitType="chars"
          delay={0.2}
        />

        <BlurText
          text={description}
          className="text-xl text-muted-foreground max-w-2xl mb-8"
          delay={0.4}
        />
      </div>
    </section>
  )
}
