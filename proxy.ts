import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';
import { routing } from './i18n/routing';
import { DEFAULT_LOCALE, LOCALE_PATH_REGEX } from './i18n/config';
import { isDisabledApiPath } from './modules/path-matcher';
import { isFeatureEnabled } from './modules/registry';

const intlMiddleware = createMiddleware(routing);

// ---------------------------------------------------------------------------
// IP allowlist / blocklist
// ---------------------------------------------------------------------------
// Set IP_ALLOWLIST or IP_BLOCKLIST in env as comma-separated values.
// Each entry is an exact IPv4/IPv6 address or a CIDR prefix (e.g. 10.0.0.0/8).
// When IP_ALLOWLIST is non-empty, only listed IPs are admitted.
// When IP_BLOCKLIST is non-empty, listed IPs are rejected with 403.
// Both checks are skipped for /_next/ and static asset paths.

type IpEntry = { cidr: false; ip: string } | { cidr: true; prefix: string; bits: number }

function parseEntries(raw: string): IpEntry[] {
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((entry): IpEntry => {
      const slash = entry.indexOf("/")
      if (slash !== -1) {
        return { cidr: true, prefix: entry.slice(0, slash), bits: parseInt(entry.slice(slash + 1), 10) }
      }
      return { cidr: false, ip: entry }
    })
}

function ipToInt(ip: string): number | null {
  const parts = ip.split(".").map(Number)
  if (parts.length !== 4 || parts.some((p) => isNaN(p) || p < 0 || p > 255)) return null
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0
}

function matchesEntry(clientIp: string, entry: IpEntry): boolean {
  if (!entry.cidr) return clientIp === entry.ip
  const clientInt = ipToInt(clientIp)
  const prefixInt = ipToInt(entry.prefix)
  if (clientInt === null || prefixInt === null) return false
  const mask = entry.bits === 0 ? 0 : (~0 << (32 - entry.bits)) >>> 0
  return (clientInt & mask) === (prefixInt & mask)
}

function matchesAny(clientIp: string, entries: IpEntry[]): boolean {
  return entries.some((e) => matchesEntry(clientIp, e))
}

const IP_ALLOWLIST: IpEntry[] = parseEntries(process.env.IP_ALLOWLIST ?? "")
const IP_BLOCKLIST: IpEntry[] = parseEntries(process.env.IP_BLOCKLIST ?? "")

function checkIpPolicy(request: NextRequest): NextResponse | null {
  if (IP_ALLOWLIST.length === 0 && IP_BLOCKLIST.length === 0) return null

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"

  if (ip === "unknown") return null // can't enforce without knowing the IP

  if (IP_BLOCKLIST.length > 0 && matchesAny(ip, IP_BLOCKLIST)) {
    return new NextResponse("Forbidden", { status: 403 })
  }

  if (IP_ALLOWLIST.length > 0 && !matchesAny(ip, IP_ALLOWLIST)) {
    return new NextResponse("Forbidden", { status: 403 })
  }

  return null
}

/**
 * Middleware that handles both i18n routing and maintenance mode.
 * When maintenance mode is enabled in settings, redirects all public
 * pages to /maintenance while allowing admin users and API routes.
 */
export default async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // IP allowlist / blocklist — applied before all other logic
  if (!pathname.startsWith('/_next/') && !pathname.includes('.')) {
    const ipBlock = checkIpPolicy(request);
    if (ipBlock) return ipBlock;
  }

  // Module-aware API gate: any API path owned by a disabled module
  // 404s here, before route handlers run.
  if (pathname.startsWith('/api/') && isDisabledApiPath(pathname)) {
    return NextResponse.json({ error: 'Module disabled' }, { status: 404 });
  }

  // Skip maintenance check for these paths FIRST (before any other processing).
  // The whole maintenance flow is also a no-op when the `maintenance-mode`
  // feature flag is disabled — projects that don't need it pay zero cost.
  const isAdminRoute = pathname.includes('/admin');
  const isMaintenancePage = pathname.includes('/maintenance');
  const isApiRoute = pathname.startsWith('/api/');
  const isInternalRoute = pathname.startsWith('/_next/') || pathname.startsWith('/_vercel/');
  const isStaticFile = pathname.includes('.');

  const skipMaintenanceCheck =
    !isFeatureEnabled('maintenance-mode') ||
    isAdminRoute || isMaintenancePage || isApiRoute || isInternalRoute || isStaticFile;

  // If not skipping, check maintenance mode
  if (!skipMaintenanceCheck) {
    try {
      // First check if user is an admin (they bypass maintenance)
      const sessionCookie = request.cookies.get('__session')?.value;
      let isAdmin = false;
      
      if (sessionCookie) {
        // Check if user is admin via API
        const adminCheckUrl = new URL('/api/auth/check-admin', request.url);
        if (adminCheckUrl.hostname === 'localhost' || adminCheckUrl.hostname === '127.0.0.1' || adminCheckUrl.hostname === '0.0.0.0') {
          adminCheckUrl.protocol = 'http:';
        }

        const adminCheckResponse = await fetch(
          adminCheckUrl,
          { 
            headers: { 
              'Cookie': `__session=${sessionCookie}`,
            },
            cache: 'no-store' 
          }
        );
        
        if (adminCheckResponse.ok) {
          const { isAdmin: adminStatus } = await adminCheckResponse.json();
          isAdmin = adminStatus;
        }
      }
      
      // Admins bypass maintenance mode
      if (isAdmin) {
        return intlMiddleware(request);
      }
      
      // Check maintenance status from API
      // Use HTTP for local internal calls to avoid SSL errors (ERR_SSL_WRONG_VERSION_NUMBER)
      const maintenanceUrl = new URL('/api/maintenance-status', request.url);
      if (maintenanceUrl.hostname === 'localhost' || maintenanceUrl.hostname === '127.0.0.1' || maintenanceUrl.hostname === '0.0.0.0') {
        maintenanceUrl.protocol = 'http:';
      }

      // Add timeout to prevent hanging if API/DB is slow
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000); // 2s timeout

      try {
        const maintenanceResponse = await fetch(
          maintenanceUrl,
          { 
            headers: { 'x-internal-request': 'true' },
            cache: 'no-store',
            signal: controller.signal
          }
        );
        clearTimeout(timeoutId);
        
        if (maintenanceResponse.ok) {
          const { maintenanceMode } = await maintenanceResponse.json();
          
          if (maintenanceMode) {
            // Get the locale from pathname or use default
            const localeMatch = pathname.match(LOCALE_PATH_REGEX);
            const locale = localeMatch ? localeMatch[1] : DEFAULT_LOCALE;
            
            // Encode the original path to pass as query param
            const returnTo = encodeURIComponent(pathname);
            
            // Redirect to maintenance page with returnTo param
            return NextResponse.redirect(
              new URL(`/${locale}/maintenance?returnTo=${returnTo}`, request.url)
            );
          }
        }
      } catch (e) {
        clearTimeout(timeoutId);
        // Ignore timeout/fetch errors and proceed
        console.warn('Maintenance check skipped due to error/timeout', e);
      }
    } catch (error) {
      // If check fails, allow request to proceed (fail-open for availability)
      console.error('Error checking maintenance status in middleware:', error);
    }
  }

  // Run the intl middleware for all requests
  return intlMiddleware(request);
}

/**
 * Middleware matcher.
 *
 * Next.js requires the matcher to be statically analyzable at build time, so
 * the locale-prefix line is a literal string. The boundary markers below let
 * `scripts/add-locale.ts` regenerate it from `i18n/config.ts` LOCALES — do
 * not delete or move them.
 */
export const config = {
  matcher: [
    '/',
    // LOCALE_MATCHER:START
    '/(en)/:path*',
    // LOCALE_MATCHER:END
    '/((?!api|_next|_vercel|.*\\..*).*)',
  ],
};
