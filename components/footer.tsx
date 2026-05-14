import Link from "next/link";
import { Mail, MapPin, Phone, Facebook, Instagram, Linkedin, Twitter, Youtube, Github } from "lucide-react";

import { FundingLogosRow } from "./funding-logos";
import { CCLicenseBadge } from "./cc-license-badge";
import { getSiteSettings } from "@/lib/settings";
import { getTranslations, getLocale } from "next-intl/server";
import ProjectLogo from "./project-logo";
import { UnderDevelopmentBadge } from "./wip/under-development-badge";

export default async function Footer() {
  const settings = await getSiteSettings()
  const t = await getTranslations('Footer')
  const commonT = await getTranslations('Common')
  const tNav = await getTranslations('Nav')
  const locale = await getLocale();

  const getHref = (href: string) => {
    if (href.startsWith("http") || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
      return href;
    }
    // Specific check for home "/"
    if (href === "/") return `/${locale}`;
    return `/${locale}${href}`;
  };

  const projectLinks = [
    { name: t("aboutUs"), href: "/our-project" },
    { name: t("objectives"), href: "/our-project/goals" },
    { name: tNav("partners"), href: "/partners" },
    { name: tNav("news"), href: "/events" },
  ]

  const resourcesLinks = [
    { name: t("results"), href: "/deliverables" },
    { name: tNav("contact"), href: "/contact" },
  ]

  return (
    <footer className="bg-muted/50 border-t border-border">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="lg:col-span-1">
            <Link href={getHref("/")} className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 rounded-lg bg-transparent flex items-center justify-center">
                <ProjectLogo />
              </div>
              <span className="font-bold text-xl text-foreground">{settings.siteName || commonT('siteName')}</span>
            </Link>
            <p className="text-muted-foreground text-sm leading-relaxed">
              {settings.siteDescription || commonT('description')}
            </p>
          </div>

          {/* Project Links */}
          <div>
            <h3 className="font-semibold text-foreground mb-4">{t("project")}</h3>
            <ul className="space-y-2">
              {projectLinks.map((link) => (
                <li key={link.name}>
                  <Link href={getHref(link.href)} className="text-muted-foreground hover:text-primary transition-colors text-sm">
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources Links */}
          <div>
            <h3 className="font-semibold text-foreground mb-4">{t("resources")}</h3>
            <ul className="space-y-2">
              {resourcesLinks.map((link) => (
                <li key={link.name}>
                  <Link href={getHref(link.href)} className="text-muted-foreground hover:text-primary transition-colors text-sm">
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="font-semibold text-foreground mb-4">{t("contact")}</h3>
            <ul className="space-y-3">
              {settings.address && (
                <li className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                  <span className="text-muted-foreground text-sm whitespace-pre-line">{settings.address}</span>
                </li>
              )}
              {settings.contactEmail && (
                <li className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-primary shrink-0" />
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="text-muted-foreground hover:text-primary transition-colors text-sm"
                  >
                    {settings.contactEmail}
                  </a>
                </li>
              )}
              {settings.contactPhone && (
                <li className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-primary shrink-0" />
                  <a
                    href={`tel:${settings.contactPhone.replace(/\s/g, '')}`}
                    className="text-muted-foreground hover:text-primary transition-colors text-sm"
                  >
                    {settings.contactPhone}
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        {/* Funding Logos */}
        <div className="border-t border-border mt-8 pt-8">
          <FundingLogosRow />

          {/* EU Funding Disclaimer - Mandatory for Erasmus+ */}
          <div className="text-center mt-4 space-y-2">
            <p className="text-muted-foreground text-xs leading-relaxed max-w-3xl mx-auto">
              Co-funded by the Erasmus+ Programme of the European Union.
            </p>
            <p className="text-muted-foreground text-xs leading-relaxed max-w-3xl mx-auto">
              The European Commission&apos;s support for the production of this website does not constitute an endorsement of the contents, which reflect the views only of the authors. The Commission cannot be held responsible for any use which may be made of the information contained therein.
            </p>
          </div>

          {/* Creative Commons License */}
          <div className="mt-4">
            <p className="text-muted-foreground text-xs leading-relaxed max-w-3xl mx-auto text-center">
              This work is licensed under a Creative Commons Attribution-ShareAlike 4.0 International License.
            </p>
          </div>
        </div>

        <div className="border-t border-border mt-4 pt-6 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-muted-foreground text-sm">
            © {new Date().getFullYear()} {settings.siteName || commonT('siteName')}. {t("rightsReserved")}
          </p>

          {/* Social Media Links */}
          <div className="flex items-center gap-4">
            {settings.socialLinks && Object.entries(settings.socialLinks).map(([platform, url]) => {
              if (!url) return null;

              const platformKey = platform.toLowerCase();
              let Icon = null;

              if (platformKey.includes("facebook")) Icon = Facebook;
              else if (platformKey.includes("instagram")) Icon = Instagram;
              else if (platformKey.includes("linkedin")) Icon = Linkedin;
              else if (platformKey.includes("twitter") || platformKey.includes("x")) Icon = Twitter;
              else if (platformKey.includes("youtube")) Icon = Youtube;
              else if (platformKey.includes("github")) Icon = Github;

              if (!Icon) return null;

              return (
                <a
                  key={platform}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted-foreground hover:text-primary transition-colors hover:scale-110 transform duration-200"
                  aria-label={platform}
                >
                  <Icon className="w-5 h-5" />
                </a>
              );
            })}
          </div>

          <div className="flex items-center gap-4">
            <Link href={getHref("/privacy-policy")} className="text-muted-foreground hover:text-primary transition-colors text-sm">
              <UnderDevelopmentBadge
                label={t("common.underDevelopment")}
                variant="secondary"
              />{t("privacyPolicy")}
            </Link>
            <Link href={getHref("/terms-and-conditions")} className="text-muted-foreground hover:text-primary transition-colors text-sm">
              <UnderDevelopmentBadge
                label={t("common.underDevelopment")}
                variant="secondary"
              />
              {t("termsOfUse")}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
