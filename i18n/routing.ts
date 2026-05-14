import {defineRouting} from 'next-intl/routing';
import {createNavigation} from 'next-intl/navigation';
import { SUPPORTED_LOCALES, DEFAULT_LOCALE } from './config';

export const routing = defineRouting({
  // A list of all locales that are supported (from shared config)
  locales: [...SUPPORTED_LOCALES],
 
  // Used when no locale matches
  defaultLocale: DEFAULT_LOCALE
});

export const {Link, redirect, usePathname, useRouter, getPathname} =
  createNavigation(routing);


