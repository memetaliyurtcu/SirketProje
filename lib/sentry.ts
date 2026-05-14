/**
 * Lightweight Sentry wrapper.
 *
 * Provides a `captureException()` helper that works whether @sentry/nextjs
 * is installed or not. Add "@sentry/nextjs" to dependencies and set
 * NEXT_PUBLIC_SENTRY_DSN to activate real error reporting.
 *
 * Activation:
 *   1. npm install @sentry/nextjs
 *   2. Set NEXT_PUBLIC_SENTRY_DSN in .env
 *   3. Create sentry.client.config.ts, sentry.server.config.ts, sentry.edge.config.ts
 *      (see https://docs.sentry.io/platforms/javascript/guides/nextjs/)
 */

type SentryModule = {
  captureException: (err: unknown, context?: Record<string, unknown>) => void
  captureMessage: (msg: string, level?: "info" | "warning" | "error") => void
  setUser: (user: { id?: string; email?: string } | null) => void
}

let _sentry: SentryModule | null = null

async function getSentry(): Promise<SentryModule | null> {
  if (_sentry) return _sentry
  try {
    // Dynamic import — won't break if the package isn't installed.
    // Ignore comments prevent bundler from trying to resolve it at build time.
    // ts-expect-error: optional peer dependency, types may not be present.
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    const mod = await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ "@sentry/nextjs") as SentryModule & Record<string, unknown>
    _sentry = {
      captureException: (err, context) =>
        mod.captureException(err, context ? { extra: context } : undefined),
      captureMessage: (msg, level = "error") =>
        mod.captureMessage(msg, level),
      setUser: mod.setUser,
    }
    return _sentry
  } catch {
    return null
  }
}

/**
 * Report an unhandled exception to Sentry.
 * Falls back to `console.error` when Sentry is not installed / configured.
 */
export async function captureException(
  err: unknown,
  context?: Record<string, unknown>
): Promise<void> {
  const sentry = await getSentry()
  if (sentry && process.env.NEXT_PUBLIC_SENTRY_DSN) {
    sentry.captureException(err, context)
  } else {
    console.error("[captureException]", err, context)
  }
}

/**
 * Report a non-fatal message to Sentry.
 */
export async function captureMessage(
  message: string,
  level: "info" | "warning" | "error" = "error"
): Promise<void> {
  const sentry = await getSentry()
  if (sentry && process.env.NEXT_PUBLIC_SENTRY_DSN) {
    sentry.captureMessage(message, level)
  } else if (level === "error") {
    console.error("[captureMessage]", message)
  }
}

/**
 * Identify the current user to Sentry for better error context.
 * Call this after successful admin login.
 */
export async function identifyUser(user: { uid: string; email: string } | null): Promise<void> {
  const sentry = await getSentry()
  if (!sentry || !process.env.NEXT_PUBLIC_SENTRY_DSN) return
  sentry.setUser(user ? { id: user.uid, email: user.email } : null)
}
