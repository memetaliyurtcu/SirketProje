import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getLocalizedValue(value: unknown, locale: string): string {
  if (!value) return ""
  if (typeof value === "string") return value
  if (typeof value === "object") {
    const val = value as Record<string, string>
    return val[locale] || val["en"] || Object.values(val)[0] || ""
  }
  return String(value)
}

// Locale mapping for Intl
const localeMap: Record<string, string> = {
  en: 'en-US',
  tr: 'tr-TR',
  de: 'de-DE',
  ro: 'ro-RO',
}

/**
 * Format a date in a locale-aware manner
 */
export function formatDate(
  date: Date | string | number,
  locale: string = 'en',
  options?: Intl.DateTimeFormatOptions
): string {
  const d = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date
  if (isNaN(d.getTime())) return ''
  
  const intlLocale = localeMap[locale] || locale
  const defaultOptions: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }
  
  return new Intl.DateTimeFormat(intlLocale, options || defaultOptions).format(d)
}

/**
 * Format a date with time in a locale-aware manner
 */
export function formatDateTime(
  date: Date | string | number,
  locale: string = 'en',
  options?: Intl.DateTimeFormatOptions
): string {
  const d = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date
  if (isNaN(d.getTime())) return ''
  
  const intlLocale = localeMap[locale] || locale
  const defaultOptions: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }
  
  return new Intl.DateTimeFormat(intlLocale, options || defaultOptions).format(d)
}

/**
 * Format a number in a locale-aware manner
 */
export function formatNumber(
  num: number,
  locale: string = 'en',
  options?: Intl.NumberFormatOptions
): string {
  const intlLocale = localeMap[locale] || locale
  return new Intl.NumberFormat(intlLocale, options).format(num)
}

/**
 * Format a number as currency in a locale-aware manner
 */
export function formatCurrency(
  num: number,
  locale: string = 'en',
  currency: string = 'EUR'
): string {
  const intlLocale = localeMap[locale] || locale
  return new Intl.NumberFormat(intlLocale, {
    style: 'currency',
    currency,
  }).format(num)
}

/**
 * Format a relative time (e.g., "2 days ago", "in 3 hours")
 */
export function formatRelativeTime(
  date: Date | string | number,
  locale: string = 'en'
): string {
  const d = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date
  if (isNaN(d.getTime())) return ''
  
  const intlLocale = localeMap[locale] || locale
  const now = new Date()
  const diffInMs = d.getTime() - now.getTime()
  const diffInSecs = Math.round(diffInMs / 1000)
  const diffInMins = Math.round(diffInSecs / 60)
  const diffInHours = Math.round(diffInMins / 60)
  const diffInDays = Math.round(diffInHours / 24)
  
  const rtf = new Intl.RelativeTimeFormat(intlLocale, { numeric: 'auto' })
  
  if (Math.abs(diffInDays) >= 1) {
    return rtf.format(diffInDays, 'day')
  } else if (Math.abs(diffInHours) >= 1) {
    return rtf.format(diffInHours, 'hour')
  } else if (Math.abs(diffInMins) >= 1) {
    return rtf.format(diffInMins, 'minute')
  } else {
    return rtf.format(diffInSecs, 'second')
  }
}
