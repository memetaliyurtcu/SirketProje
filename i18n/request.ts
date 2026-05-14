import {getRequestConfig} from 'next-intl/server';
import {routing} from './routing';
import { adminDb } from '@/lib/admin';

/**
 * Load messages for a locale
 * Priority: 1. Local JSON file, 2. Firestore
 */
import { unstable_cache } from 'next/cache';

const getFirestoreTranslations = unstable_cache(
  async (locale: string) => {
    try {
      const doc = await adminDb.collection('i18n').doc(locale).get();
      if (doc.exists) {
        const data = doc.data();
        if (data?.messages) {
          return data.messages as Record<string, unknown>;
        }
      }
    } catch (error) {
      console.warn(`Failed to load translations from Firestore for ${locale}:`, error);
    }
    return null;
  },
  ['i18n-translations'],
  { 
    revalidate: false,
    tags: ['i18n-cache']
  }
);

async function loadLocalMessages(locale: string): Promise<Record<string, unknown> | null> {
  try {
    const messages = await import(`@/messages/${locale}.json`);
    return messages.default || messages;
  } catch {
    return null;
  }
}

async function loadMessages(locale: string): Promise<Record<string, unknown>> {
  // 1. Try loading from local JSON files first
  const localMessages = await loadLocalMessages(locale);
  if (localMessages && Object.keys(localMessages).length > 0) {
    // Try to merge with Firestore (Firestore overrides take priority)
    try {
      const firestoreMessages = await getFirestoreTranslations(locale);
      if (firestoreMessages) {
        return deepMerge(localMessages, firestoreMessages);
      }
    } catch {
      // Firestore unavailable, use local only
    }
    return localMessages;
  }

  // 2. Try loading from Firestore (cached)
  const firestoreMessages = await getFirestoreTranslations(locale);
  if (firestoreMessages) {
    return firestoreMessages;
  }

  // 3. Fallback to English
  if (locale !== 'en') {
    console.warn(`No translations found for ${locale}, falling back to English`);
    return loadMessages('en');
  }

  // Last resort: empty object
  console.error('No English translations found!');
  return {};
}

function deepMerge(base: Record<string, unknown>, override: Record<string, unknown>): Record<string, unknown> {
  const result = { ...base };
  for (const key of Object.keys(override)) {
    if (
      result[key] && typeof result[key] === 'object' && !Array.isArray(result[key]) &&
      override[key] && typeof override[key] === 'object' && !Array.isArray(override[key])
    ) {
      result[key] = deepMerge(result[key] as Record<string, unknown>, override[key] as Record<string, unknown>);
    } else {
      result[key] = override[key];
    }
  }
  return result;
}
 
export default getRequestConfig(async ({requestLocale}) => {
  // This typically corresponds to the `[locale]` segment
  let locale = await requestLocale;
 
  // Ensure that a valid locale is used
  if (!locale || !routing.locales.includes(locale as typeof routing.locales[number])) {
    locale = routing.defaultLocale;
  }
 
  return {
    locale,
    messages: await loadMessages(locale),
    // Handle missing messages gracefully instead of throwing errors
    onError: (error) => {
      // Log in development, suppress in production to avoid build failures
      if (process.env.NODE_ENV === 'development') {
        console.warn('Translation error:', error.message);
      }
    },
    getMessageFallback: ({namespace, key}) => {
      // Return the key itself as fallback
      return `${namespace}.${key}`;
    }
  };
});

