import type { Metadata } from "next"
import { MapPin, Mail, Clock } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import SplitText from "@/components/split-text"
import FadeContent from "@/components/fade-content"
import ScrollReveal from "@/components/scroll-reveal"
import ContactForm from "@/components/contact-form"
import { ContentViewTracker } from "@/components/content-view-tracker"
import { getSiteSettings } from "@/lib/settings"
import { getTranslations } from "next-intl/server"
import { HeroSection } from "@/components/sections/hero-section"


export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Contact' });

  return {
    title: t('heroTitle'),
    description: t('heroSubtitle'),
  };
}

export default async function ContactPage() {
  const settings = await getSiteSettings()
  const t = await getTranslations('Contact')

  const contactInfo = [
    {
      icon: MapPin,
      title: t('infoLabels.address'),
      content: settings.address || t('addressFallback'),
      show: true, // Always show address card, even if fallback
    },
    {
      icon: Mail,
      title: t('infoLabels.email'),
      content: settings.contactEmail || t('emailFallback'),
      link: settings.contactEmail ? `mailto:${settings.contactEmail}` : undefined,
      show: true,
    },
    {
      icon: Clock,
      title: t('infoLabels.officeHours'),
      content: settings.officeHours || t('hoursFallback'),
      show: true,
    },
  ]
  // Note: Previously filtered by 'show', but since we have fallbacks, we might want to show them? 
  // The original logic was: show: !!settings.address.
  // If we want to show fallbacks, set show to true. If we only want to show if data exists, keep old logic.
  // Requirement is to remove hardcoded text "Address not available".
  // If settings.address is missing, we use t('addressFallback').
  // Whether we show the card or not is a design choice. Let's assume we show it with fallback message.


  // Build map URL from coordinates
  const { lat, lng } = settings.mapCoordinates
  const mapEmbedUrl = `https://maps.google.com/maps?q=${lat},${lng}&z=16&output=embed`
  const mapLinkUrl = `https://www.google.com/maps?q=${lat},${lng}&z=17`

  return (
    <>
      <ContentViewTracker contentId="contact" contentType="static_page" />

      {/* Hero Section */}
      <HeroSection
        tag={t('heroTag')}
        title={t('heroTitle')}
        subtitle={t('heroSubtitle')}
        variant="compact"
      />

      {/* Contact Content */}
      <section className="py-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-3 gap-12">
            {/* Contact Form */}
            <div className="lg:col-span-2">
              <ScrollReveal>
                <Card className="border-border/50">
                  <CardContent className="p-6 md:p-8">
                    <h2 className="text-2xl font-bold text-foreground mb-6">{t('formTitle')}</h2>
                    <ContactForm />
                  </CardContent>
                </Card>
              </ScrollReveal>
            </div>

            {/* Contact Info */}
            <div className="lg:col-span-1">
              <ScrollReveal direction="right">
                <div className="space-y-6">
                  {contactInfo.map((info, index) => (
                    <Card key={index} className="border-border/50">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                            <info.icon className="w-5 h-5 text-primary" />
                          </div>
                          <div>
                            <h3 className="font-medium text-foreground mb-1">{info.title}</h3>
                            {info.link ? (
                              <a
                                href={info.link}
                                className="text-muted-foreground hover:text-primary transition-colors whitespace-pre-line text-sm"
                              >
                                {info.content}
                              </a>
                            ) : (
                              <p className="text-muted-foreground whitespace-pre-line text-sm">{info.content}</p>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}

                  {/* Google Maps Embed */}
                  <Card className="border-border/50 overflow-hidden">
                    <div className="aspect-4/3 relative">
                      <iframe
                        src={mapEmbedUrl}
                        width="100%"
                        height="100%"
                        style={{ border: 0 }}
                        allowFullScreen
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        title={`Office Location - ${settings.address?.split('\n')[0] || 'Our Office'}`}
                        className="absolute inset-0"
                      />
                    </div>
                    <div className="p-3 bg-muted/50 text-center">
                      <a
                        href={mapLinkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary text-sm hover:underline"
                      >
                        {t('viewMap')} →
                      </a>
                    </div>
                  </Card>
                </div>
              </ScrollReveal>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
