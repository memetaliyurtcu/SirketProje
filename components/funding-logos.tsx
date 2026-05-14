"use client";

import Image from "next/image";
import { useTheme } from "next-themes";
import { useState, useEffect } from "react";
import FadeContent from "./fade-content";
import { useLocale } from "next-intl";

// EU "Co-funded by" logo is supplied per-locale under public/EU/<locale>/.
// Update this list to match the locale folders shipped under public/EU/;
// missing locales fall back to English.
const EU_AVAILABLE_LOCALES = ['en', 'de', 'tr'];

// Get the logo path for EU based on locale
function getEuLogoPath(locale: string, isDark: boolean): string {
    const effectiveLocale = EU_AVAILABLE_LOCALES.includes(locale) ? locale : 'en';
    return isDark
        ? `/EU/${effectiveLocale}/horizontal/co-funded_RGB_WHITE.png`
        : `/EU/${effectiveLocale}/horizontal/co-funded_RGB_POS.png`;
}

export function FundingLogosRow() {
    const { resolvedTheme } = useTheme();
    const [mounted, setMounted] = useState(false);
    const locale = useLocale();

    // Avoid hydration mismatch
    useEffect(() => {
        setMounted(true);
    }, []);

    const isDark = mounted && resolvedTheme === "dark";

    // Get locale-aware logo paths
    const euLogo = getEuLogoPath(locale, isDark);

    // Erasmus: only one universal version
    const erasmusLogo = "/Erasmus/Erasmus+_Logo.svg";

    return (
        <div className="flex w-full items-center justify-center gap-6 sm:gap-8 py-6 flex-wrap">
            <FadeContent delay={0.2} direction="up">
                <Image
                    src={euLogo}
                    alt="Co-funded by the European Union"
                    width={200}
                    height={60}
                    className="h-10 sm:h-12 w-auto"
                    style={{ objectFit: "contain" }}
                />
            </FadeContent>
            <FadeContent delay={0.4} direction="up">
                <Image
                    src={erasmusLogo}
                    alt="Erasmus+"
                    width={200}
                    height={60}
                    className={`h-10 sm:h-12 w-auto`}
                    style={{ objectFit: "contain" }}
                />
            </FadeContent>
            <FadeContent delay={0.6} direction="up">
                <a
                    href="https://creativecommons.org/licenses/by-sa/4.0/"
                    target="_blank"
                    rel="noopener noreferrer license"
                    aria-label="CC BY-SA 4.0"
                >
                    <Image
                        src="/CC/csm_by-sa_6d0bb4bb5e.png"
                        alt="CC BY-SA 4.0"
                        width={120}
                        height={42}
                        className="h-10 sm:h-12 w-auto"
                        style={{ objectFit: "contain" }}
                    />
                </a>
            </FadeContent>
        </div>
    );
}
