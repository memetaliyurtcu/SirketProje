# CMS Feature Catalog

A comprehensive inventory of features a modern CMS _could_ have, mapped
against what **CMS-Template** ships today. Use this for roadmap
planning, gap analysis, and forking decisions.

## Legend

| Symbol | Meaning                                                  |
| ------ | -------------------------------------------------------- |
| ✅     | Implemented and ready to use                             |
| 🟡     | Partial — present but limited, or wired but not surfaced |
| ❌     | Missing — would need to be built                         |
| ➕     | Out of scope but easy to add (drop-in integration)       |

---

## 1. Content modelling

| Feature                      | Status | Where                                                                     | Notes                                                                                                                                                                                                                           |
| ---------------------------- | :----: | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Typed content schema         |   ✅   | `lib/types.ts`                                                            | Single source of truth for `Event`, `Publication`, `Download`, `Partner`, `ProjectActivity`, `SitePage`, `ContactMessage`, `AdminUser`, etc. Plain TS interfaces over Firestore docs.                                           |
| Block-based content          |   ✅   | `lib/types.ts:1-22`                                                       | `ContentBlock` with 14 typed `BlockType`s (hero, richText, image, gallery, stats, partnersGrid, ctaRow, eventsGrid, downloadsGrid, publicationsGrid, timeline, cardsGrid, metricsGrid, projectActivityGrid).                    |
| Page-level dynamic content   |   ✅   | `sitePages` collection                                                    | Block-based pages stored as `ContentBlock[]`, rendered via `components/page-content-renderer.tsx`.                                                                                                                              |
| Reusable components / blocks |   ✅   | `app/api/admin/snippets/route.ts`, `app/api/admin/snippets/[id]/route.ts` | Full CRUD for `contentSnippets` collection — save any `ContentBlock[]` array as a named snippet and reuse it across pages.                                                                                                      |
| Cross-references / relations |   🟡   | implicit via slugs                                                        | No formal references table; lookups are by slug or id. Works but doesn't enforce integrity at write time.                                                                                                                       |
| Categories / taxonomy        |   ✅   | `app/api/admin/tags/route.ts`, `app/api/admin/tags/[id]/route.ts`         | Tag manager with CRUD, rename, color, per-category filtering, usage counts. Auto-tag suggestions via `lib/auto-tag.ts` + `app/api/admin/tags/suggest/route.ts`.                                                                 |
| Custom content types         |   ❌   | —                                                                         | Adding a new collection is a code change, not a CMS-side action. Headless-CMS-style "model builder" is out of scope.                                                                                                            |
| Field-level validation       |   ✅   | `lib/validation/schemas.ts`                                               | Central Zod schema registry for all write payloads: `EventWriteSchema`, `PublicationWriteSchema`, `DownloadWriteSchema`, `PartnerWriteSchema`, `ProjectActivityWriteSchema`, `ContactMessageSchema`, `SiteSettingsWriteSchema`. |
| Rich-text editing (WYSIWYG)  |   ✅   | `components/quill-editor.tsx`, `quill-content-viewer.tsx`                 | Quill 2.x. Renderer is server-safe. Gated by feature flag `rich-text`.                                                                                                                                                          |
| Markdown editing             |   ✅   | `components/markdown-editor.tsx`                                          | Split-pane editor (write / preview / side-by-side) with zero-dependency inline Markdown renderer. No dangerouslySetInnerHTML — renders via DOM tree.                                                                            |
| Visual page builder          |   ✅   | `components/react-page-editor.tsx`, `react-page-plugins.tsx`              | `@react-page/editor` with custom plugins (hero, stats, feature cards, CTA, two-column, quote, accordion, partners-grid, alert). Gated by feature flag `page-builder`.                                                           |
| Code editor (raw HTML/JSON)  |   ✅   | `components/code-block.tsx`                                               | `CodeBlockEditor` with language selector, filename, line-number toggle, and collapsible preview. `CodeBlockViewer` with copy-to-clipboard and optional line numbers.                                                            |

---

## 2. Authoring UX

| Feature                             | Status | Where                                                                                                          | Notes                                                                                                                                                                                          |
| ----------------------------------- | :----: | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Drafts / published states           |   ✅   | `lib/types.ts`                                                                                                 | Every content type has `status: "draft" \| "published"`. `firestore.rules` enforces public reads see only `published`.                                                                         |
| Scheduled publishing                |   ✅   | `app/api/admin/publish-scheduled/route.ts`, `.github/workflows/cron.yml`                                       | Cron-triggered endpoint scans for draft docs with elapsed `publishAt`, flips to `published`, and calls `revalidatePath()`. GitHub Actions schedule fires every 5 minutes.                      |
| Content preview                     |   ✅   | `app/api/preview/route.ts`, `app/api/preview/exit/route.ts`, `lib/preview.ts`, `components/preview-banner.tsx` | HMAC-signed `__preview` cookie. `GET /api/preview?redirect=/en/events/slug` activates preview; `/api/preview/exit` clears it. Banner with "Exit preview" shown while active.                   |
| Auto-save                           |   ✅   | `hooks/use-auto-save.ts`, `components/auto-save-indicator.tsx`                                                 | `useAutoSave(data, onSave, debounceMs)` hook + `<AutoSaveIndicator>` status widget. Debounces 2 s, shows idle/pending/saving/saved/error states.                                               |
| Undo / redo (in editor)             |   🟡   | Quill / react-page                                                                                             | Whatever the underlying editors provide; no app-level undo across forms.                                                                                                                       |
| Concurrent-edit detection           |   ✅   | `app/api/admin/lock/route.ts`, `hooks/use-content-lock.ts`                                                     | Optimistic content locking via `contentLocks` Firestore collection (30-min TTL). POST acquires; DELETE releases; heartbeat hook auto-renews. 409 on conflict with locker's email.              |
| Real-time collaboration             |   ❌   | —                                                                                                              | Out of scope. Would need Yjs / Liveblocks / similar.                                                                                                                                           |
| Comments on content                 |   ✅   | `app/api/admin/comments/route.ts`, `app/api/admin/comments/[id]/route.ts`                                      | Editorial comments stored in `{collection}/{docId}/comments` subcollection. GET/POST on parent; PATCH (resolve / edit) and DELETE on individual comment. Only author or admin may edit/delete. |
| @-mentions                          |   ✅   | `app/api/admin/comments/route.ts`                                                                              | POST comment parser detects `@email` patterns, resolves to UIDs via `adminUsers`, stores `mentions[]` array in comment doc. Response includes resolved UIDs.                                   |
| Editorial workflow (review/approve) |   ✅   | `app/api/admin/review/route.ts`                                                                                | `reviewStatus` state machine: `submit` → `pending_review` → `approved` / `rejected`. Separate from `status` field to preserve backward compat. Logs to `reviewLog` collection.                 |
| Bulk actions in lists               |   ✅   | `app/api/admin/bulk/route.ts`                                                                                  | PATCH `/api/admin/bulk` — `delete`, `publish`, `unpublish` on up to 100 IDs. Batched Firestore writes (max 500/batch). 207 on partial failure. Delete requires admin role.                     |
| Keyboard shortcuts                  |   ✅   | `hooks/use-keyboard-shortcut.ts`                                                                               | `useKeyboardShortcut` hook with cross-platform Ctrl/Cmd handling. Pre-wired `useAdminKeyboardShortcuts`: Ctrl/Cmd+K focuses search, Ctrl/Cmd+S triggers save.                                  |
| Localised text fields               |   ✅   | `components/admin/localized-text-field.tsx`                                                                    | One field, multiple locale tabs. Used across admin forms.                                                                                                                                      |

---

## 3. Authentication & access control

| Feature                           | Status | Where                                                                                                                        | Notes                                                                                                                                                                                       |
| --------------------------------- | :----: | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Email/password auth               |   ✅   | Firebase Auth                                                                                                                | Configured in `lib/client.ts` / `lib/admin.ts`.                                                                                                                                             |
| Session cookies                   |   ✅   | `lib/session.ts`                                                                                                             | HTTP-only `__session` cookie, 5-day expiry, server-verified via Admin SDK.                                                                                                                  |
| Role-based access control         |   ✅   | `lib/api-guard.ts`, `firestore.rules`                                                                                        | Two roles: `admin`, `editor`. Enforced at API and DB rule level.                                                                                                                            |
| User management UI                |   ✅   | `app/[locale]/admin/users`                                                                                                   | Admin role only. Module: `admin-users`.                                                                                                                                                     |
| Audit log of admin actions        |   ✅   | `lib/api-guard.ts:logAdminAction`, `lib/analytics-server.ts:recordAuditLog`                                                  | Writes to `auditLogs`. Gated by feature flag `audit-log`. Viewer at `/admin/audit-logs`.                                                                                                    |
| OAuth / social login              |   ✅   | `components/google-sign-in-button.tsx`                                                                                       | Google Sign-In via Firebase Auth `signInWithPopup(GoogleAuthProvider)` → POST `/api/auth/session`. Dynamic import of Auth client SDK. Inline SVG icon, no external deps.                    |
| Single sign-on (SAML / OIDC)      |   ❌   | —                                                                                                                            | Would require Firebase Auth + Identity Platform upgrade.                                                                                                                                    |
| Two-factor auth (TOTP / WebAuthn) |   ✅   | `lib/totp.ts`, `app/api/auth/totp/setup/route.ts`, `app/api/auth/totp/verify/route.ts`, `app/api/auth/totp/disable/route.ts` | RFC 6238 TOTP using Node `crypto` (no npm deps). Setup → QR code via `api.qrserver.com`. Verify activates or checks active TOTP. Disable by admin (self or target uid).                     |
| Password reset flow               |   ✅   | `app/[locale]/admin/login/page.tsx`                                                                                          | "Forgot password" link fires Firebase `sendPasswordResetEmail`; success/error shown inline.                                                                                                 |
| Field-level permissions           |   ❌   | —                                                                                                                            | RBAC is per-route/collection, not per-field.                                                                                                                                                |
| Per-collection permissions        |   🟡   | `firestore.rules`                                                                                                            | Custom rules per collection but pattern is uniform; no per-user collection ACLs.                                                                                                            |
| API tokens / service accounts     |   ✅   | `lib/api-token.ts`, `app/api/admin/api-tokens/`                                                                              | SHA-256-hashed tokens stored in `apiTokens` collection. `Bearer cms_…` accepted by all admin endpoints alongside session cookies. Create/revoke via admin API.                              |
| IP allowlisting                   |   ✅   | `proxy.ts`                                                                                                                   | Pure-TS IPv4 CIDR matcher (Edge-safe, no `net` module). `IP_ALLOWLIST` and `IP_BLOCKLIST` env vars accept comma-separated IPs and CIDR ranges. Checked before maintenance and module gates. |
| Brute-force protection            |   ✅   | `lib/rate-limit.ts`, `lib/api-guard.ts`                                                                                      | Rate limiter on contact + auth + all admin mutation endpoints (60/min editor, 30/min admin-only).                                                                                           |

---

## 4. Internationalisation (i18n)

| Feature                          | Status | Where                                                            | Notes                                                                                                                                                                             |
| -------------------------------- | :----: | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Locale-prefixed routes           |   ✅   | `app/[locale]/...`                                               | next-intl + `proxy.ts` middleware.                                                                                                                                                |
| Static locale messages           |   ✅   | `messages/<locale>.json`                                         | English ships with the template; `npm run locale:add` scaffolds others.                                                                                                           |
| Firestore-backed translations    |   ✅   | `i18n/request.ts`, `i18n` collection                             | Local file + Firestore overrides; admin can edit per-locale.                                                                                                                      |
| Single-source locale registry    |   ✅   | `i18n/config.ts`                                                 | One `LOCALES` array drives routing + middleware matcher (regenerated by `add-locale.ts`).                                                                                         |
| Translation manager UI           |   ✅   | `app/[locale]/admin/i18n`                                        | Admin can edit / sync / upload / export translations. Module: `admin-i18n` (large profile).                                                                                       |
| Localized dynamic content        |   ✅   | `lib/data.ts:getLocalizedValue`                                  | Firestore docs use `{ en, de, ... }` field shape.                                                                                                                                 |
| Right-to-left support            |   ✅   | `app/[locale]/layout.tsx`, `i18n/config.ts:LocaleDefinition.dir` | `dir` resolved from locale registry and emitted on `<html>`.                                                                                                                      |
| Translation memory / suggestions |   ✅   | `app/api/admin/ai/translate/route.ts`                            | AI-powered translation via Claude. POST `{text, sourceLocale, targetLocale, context?}` → `{translation}`. Preserves HTML tags and `{variable}` placeholders. Supports 10 locales. |
| Hreflang tags                    |   ✅   | `app/[locale]/layout.tsx:generateMetadata`                       | `alternates.languages` map emits `<link rel="alternate" hreflang>` for every registered locale.                                                                                   |
| Per-locale URL slugs             |   ✅   | `lib/locale-slug.ts`                                             | `LocalizedSlug = string \| Record<locale, string>`. Helpers: `getLocalizedSlug()`, `normalizeSlug()`, `validateLocalizedSlug()`.                                                  |

---

## 5. Public site / SEO

| Feature                   | Status | Where                                                                                                | Notes                                                                                                                                                |
| ------------------------- | :----: | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Server-side rendering     |   ✅   | Next.js App Router                                                                                   | RSC by default; client islands where needed.                                                                                                         |
| Static generation / ISR   |   ✅   | per-page `revalidate`, admin API routes                                                              | `revalidate = 3600` on key pages; `revalidatePath()` called after every admin create / update / delete mutation.                                     |
| Sitemap.xml               |   ✅   | `app/sitemap.ts`                                                                                     | Generated dynamically.                                                                                                                               |
| robots.txt                |   ✅   | `app/robots.ts`                                                                                      | Generated dynamically.                                                                                                                               |
| Per-page metadata         |   ✅   | `generateMetadata` in pages                                                                          | Title, description, OG image, locale.                                                                                                                |
| OG / Twitter cards        |   ✅   | `app/[locale]/layout.tsx`, per-page metadata                                                         | Generated from `lib/settings.ts` + page-level overrides.                                                                                             |
| Structured data (JSON-LD) |   ✅   | `app/[locale]/(public)/events/[slug]/page.tsx`, `app/[locale]/(public)/publications/[slug]/page.tsx` | `schema.org/Event` on event detail pages; `schema.org/ScholarlyArticle` on publication detail pages.                                                 |
| Canonical URLs            |   ✅   | `app/[locale]/layout.tsx:generateMetadata`                                                           | `alternates.canonical` set to `${baseUrl}/${locale}` in root layout.                                                                                 |
| Breadcrumbs               |   ✅   | `components/breadcrumbs.tsx`                                                                         | `<Breadcrumbs items={[...]} />` with home shortcut, chevron separators, `aria-current="page"` on last segment.                                       |
| Site-wide search          |   ✅   | `app/api/search/route.ts`, `components/search-box.tsx`                                               | Searches Firestore collections. Simple text contains; not full-text.                                                                                 |
| Search analytics          |   ✅   | `app/api/search/route.ts`, `searchLogs` collection                                                   | Every successful search query is logged (query text, result count, IP hash, timestamp) to Firestore.                                                 |
| RSS / Atom feed           |   ✅   | `app/feed.xml/route.ts`                                                                              | RSS 2.0 feed combining latest published events and publications. Autodiscovery `<link>` emitted via layout metadata.                                 |
| Social share buttons      |   ✅   | `components/social-share.tsx`                                                                        | Twitter/X, LinkedIn, Facebook share links + copy-to-clipboard on event and publication detail pages.                                                 |
| Print stylesheet          |   ✅   | `app/globals.css`                                                                                    | `@media print` block: hides nav/buttons/chat/banners, resets backgrounds/shadows, shows full URLs after links, `@page` margin, orphan/widow control. |
| AMP / mobile pages        |   ❌   | —                                                                                                    | App Router doesn't support AMP; deprecated anyway.                                                                                                   |

---

## 6. Forms & public interaction

| Feature                    | Status | Where                                                                                              | Notes                                                                                                                                                                  |
| -------------------------- | :----: | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Contact form               |   ✅   | `components/contact-form.tsx`, `app/api/contact/route.ts`                                          | Module: `contact`.                                                                                                                                                     |
| Honeypot spam protection   |   ✅   | `lib/contact.ts`                                                                                   | —                                                                                                                                                                      |
| Rate limiting              |   ✅   | `lib/rate-limit.ts`, `lib/api-guard.ts`                                                            | Sliding window applied to contact + auth. All admin mutation endpoints also rate-limited: 60/min per UID (editor), 30/min per UID+IP (admin-only routes).              |
| CAPTCHA / hCaptcha         |   ✅   | `lib/captcha.ts`, `app/api/contact/route.ts`                                                       | hCaptcha `siteverify` integration. Set `HCAPTCHA_SECRET_KEY`; skips transparently when absent (dev/test). Contact route verifies token before processing.              |
| Newsletter signup          |   ✅   | `app/api/newsletter/route.ts`, `components/newsletter-signup.tsx`                                  | Email capture with Firestore storage; optionally forwards to Mailchimp (set `MAILCHIMP_API_KEY` + `MAILCHIMP_LIST_ID`). Rate-limited at 3/15min.                       |
| Comments on public content |   ✅   | `app/api/comments/route.ts`, `app/api/admin/public-comments/route.ts`                              | Public GET/POST with pending→approved moderation flow; rate-limited 3/10min. Admin PATCH (approve/reject) and DELETE. Stored in `{collection}/{docId}/publicComments`. |
| Public file uploads        |   ❌   | —                                                                                                  | All Storage uploads are admin-only.                                                                                                                                    |
| GDPR consent banner        |   ✅   | `components/gdpr-cookie-banner.tsx`                                                                | Fixed-bottom banner, accept/decline, `localStorage` persisted. Rendered in `app/[locale]/layout.tsx`.                                                                  |
| Surveys / polls            |   ✅   | `app/api/polls/[id]/route.ts`, `app/api/admin/polls/route.ts`, `app/api/admin/polls/[id]/route.ts` | `polls` collection. Public GET (totals only) and POST (vote, 1/day/IP rate-limit). Admin CRUD, open/close, optional `endsAt`.                                          |

---

## 7. Media & assets

| Feature                  | Status | Where                                                     | Notes                                                                                                                                                                       |
| ------------------------ | :----: | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| File uploads from admin  |   ✅   | `app/api/admin/upload/route.ts`, Firebase Storage         | —                                                                                                                                                                           |
| Image optimisation       |   ✅   | `next/image` + `components/safe-image.tsx`                | Next.js handles format / size; `safe-image` adds fallback / loading state.                                                                                                  |
| Responsive images        |   ✅   | `next/image`                                              | Automatic `srcset`.                                                                                                                                                         |
| Lazy loading             |   ✅   | `next/image` default                                      | —                                                                                                                                                                           |
| Image gallery viewer     |   ✅   | `components/image-gallery.tsx`                            | Lightbox-style.                                                                                                                                                             |
| Media library / browser  |   ✅   | `app/api/admin/media/route.ts`                            | GET paginated Firebase Storage listing (`bucket.getFiles()`) with folder filter and page token. DELETE removes file with path-traversal protection.                         |
| Image cropping / editing |   🟡   | `components/focal-point-selector.tsx`                     | Click/drag or arrow-key (5% step) focal-point picker. Outputs `{x, y}` (0–100%). Grid overlay, crosshair, keyboard accessible. No crop — focal-point only.                  |
| Video uploads            |   ✅   | `components/video-player.tsx`                             | Universal player for YouTube (`youtube-nocookie.com`), Vimeo, and native video files. Click-to-play placeholder for embeds; mute-toggle button for autoplayed native video. |
| File metadata tracking   |   ✅   | `app/api/admin/upload/route.ts`, `mediaAssets` collection | Every upload writes a `mediaAssets/{path}` doc with url, originalName, size, mimeType, folder, uploadedBy, uploadedAt.                                                      |
| Asset usage tracking     |   ✅   | `app/api/admin/upload/usage/route.ts`                     | GET `?path=` scans 5 collections for references to a Storage path (scalar and array fields). Returns list of docs that use the asset.                                       |

---

## 8. Cross-cutting features (with feature flags)

| Feature                    | Flag                 | Status | Where                                                          | Notes                                                                                                                                                                                      |
| -------------------------- | -------------------- | :----: | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Revisions / change history | `revisions`          |   ✅   | `lib/revision/`, `app/[locale]/admin/history`                  | Git-like diffs and revert UI. Module: `admin-revisions`.                                                                                                                                   |
| Audit log                  | `audit-log`          |   ✅   | `lib/api-guard.ts:logAdminAction`                              | Every admin mutation logged. Module: `admin-audit`.                                                                                                                                        |
| Analytics tracking         | `analytics-tracking` |   ✅   | `lib/analytics-server.ts:recordAnalyticsEvent`                 | Pageview + content_view events.                                                                                                                                                            |
| Page builder (visual)      | `page-builder`       |   ✅   | `components/react-page-*`                                      | —                                                                                                                                                                                          |
| Rich-text editor           | `rich-text`          |   ✅   | `components/quill-editor.tsx`                                  | —                                                                                                                                                                                          |
| Maintenance mode           | `maintenance-mode`   |   ✅   | `proxy.ts`, `app/[locale]/maintenance`                         | Admin toggle in Settings; admins bypass.                                                                                                                                                   |
| Feature flags (custom)     | —                    |   ✅   | `lib/runtime-flags.ts`, `app/api/admin/feature-flags/route.ts` | `unstable_cache` wrapper reads Firestore `settings/featureFlags` (TTL 60 s). PUT writes overrides; `revalidateTag("feature-flags")` flushes cache. GET returns static + runtime overrides. |
| A/B testing / experiments  | —                    |   ✅   | `lib/growthbook.ts`, `app/api/experiments/route.ts`            | GrowthBook REST API wrapper with 60 s in-memory cache. `isFeatureOn()`, `getFeatureValue<T>()`. GET `/api/experiments` serves features to client with `s-maxage=60`.                       |

---

## 9. Analytics & observability

| Feature                       | Status | Where                                                                                                    | Notes                                                                                                                                                                                   |
| ----------------------------- | :----: | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pageview tracking             |   ✅   | `app/api/analytics/pageview/route.ts`, `components/analytics-provider.tsx`                               | First-party events to Firestore.                                                                                                                                                        |
| Content-view tracking         |   ✅   | `components/content-view-tracker.tsx`                                                                    | Per-document event when a detail page renders.                                                                                                                                          |
| Custom events                 |   ✅   | `lib/analytics-client.ts`, `app/api/analytics/track/route.ts`                                            | `track()`, `trackPageView()`, `trackContentView()`, `trackDownload()`, `trackContactSubmit()` helpers. Sends to internal Firestore endpoint and optionally GA4.                         |
| KPI dashboard                 |   ✅   | `app/[locale]/admin/analytics`, `components/admin-analytics/*`                                           | KPI cards, charts (Recharts), top content, world map. Module: `admin-analytics`.                                                                                                        |
| Daily aggregation             |   ✅   | `analyticsDaily` collection, `lib/analytics-server.ts`                                                   | Counter-style daily docs.                                                                                                                                                               |
| Top pages / top downloads     |   ✅   | `components/admin-analytics/top-content.tsx`                                                             | —                                                                                                                                                                                       |
| Geographic heatmap            |   ✅   | `components/admin-analytics/world-map.tsx`                                                               | —                                                                                                                                                                                       |
| Funnel analysis               |   ✅   | `lib/funnel.ts`, `app/api/admin/analytics-data/funnel/route.ts`                                          | POST a `FunnelDefinition`; loads analytics events, indexes by `sessionId`, computes ordered step matches. Returns per-step conversion rate and drop-off.                                |
| Session recording             |   ❌   | —                                                                                                        | Out of scope. Hook PostHog / FullStory if needed.                                                                                                                                       |
| Heatmaps                      |   ❌   | —                                                                                                        | Same.                                                                                                                                                                                   |
| Error tracking                |   ✅   | `lib/sentry.ts`, `app/global-error.tsx`                                                                  | Provider-agnostic `captureException()` / `captureMessage()` helpers. Activates when `NEXT_PUBLIC_SENTRY_DSN` is set and `@sentry/nextjs` is installed. Global error boundary wired.     |
| Performance / Core Web Vitals |   ✅   | `lib/web-vitals.ts`, `app/api/analytics/vitals/route.ts`, `app/api/admin/analytics-data/vitals/route.ts` | `PerformanceObserver` captures LCP, FCP, CLS, INP, TTFB. Sends to `/api/analytics/vitals`. Admin endpoint aggregates p75 + rating buckets (good / needs-improvement / poor) per metric. |
| Server log aggregation        |   ✅   | `lib/analytics-server.ts:recordSystemLog`, `components/admin-analytics/logs-view.tsx`                    | `recordSystemLog()` writes to `systemLogs`; admin viewer paginates and filters by level/source.                                                                                         |
| Uptime monitoring             |   ❌   | —                                                                                                        | External service. Hook UptimeRobot / Better Stack.                                                                                                                                      |

---

## 10. Operations & infrastructure

| Feature               | Status | Where                                                                    | Notes                                                                                                                                                                                                            |
| --------------------- | :----: | ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Docker build          |   ✅   | `Dockerfile`, `docker-compose.yml`                                       | Multi-stage standalone build.                                                                                                                                                                                    |
| Backup / export       |   ✅   | `scripts/export-firestore.ts`                                            | `npm run db:export` dumps all collections to a timestamped JSON file. Supports `--collections` and `--out` flags.                                                                                                |
| Restore from backup   |   ✅   | `scripts/restore-firestore.ts`                                           | `npx tsx scripts/restore-firestore.ts --file backup.json`. Reads the export format, deserialises ISO strings back to Timestamps, batch-writes in 400-doc chunks. Flags: `--collections`, `--dry-run`, `--merge`. |
| DB migrations         |   ❌   | —                                                                        | Firestore is schemaless; no migration framework. Schema changes are code-level.                                                                                                                                  |
| Bulk imports          |   ✅   | `scripts/import-csv.ts`                                                  | `npm run db:import --collection <name> --file <path>`. Parses CSV, coerces dates/numbers/booleans/arrays, batch-writes with `--dry-run` support.                                                                 |
| Bulk exports          |   ✅   | `scripts/export-firestore.ts`                                            | Full DB JSON dump (see Backup/export row above).                                                                                                                                                                 |
| Webhooks (outgoing)   |   ✅   | `lib/webhooks.ts`, `webhookDeliveries` collection                        | `dispatchWebhook(event, payload)` fans out to per-event endpoint configs. HMAC-SHA256 signed. Delivery log stored in Firestore.                                                                                  |
| Event bus             |   ✅   | `lib/event-bus.ts`                                                       | Typed in-process `eventBus` singleton (Node `EventEmitter` wrapper). 15 named events: `content.*`, `contact.*`, `user.*`, `comment.*`, `media.*`, `review.*`. Full TypeScript inference on payloads.             |
| Cron / scheduled jobs |   ✅   | `.github/workflows/cron.yml`, `app/api/admin/publish-scheduled/route.ts` | GitHub Actions every-5-min schedule fires the publish-scheduled endpoint.                                                                                                                                        |
| Email sending         |   ✅   | `lib/email.ts`, `app/api/contact/route.ts`                               | Provider-agnostic `sendEmail()`. Set `EMAIL_PROVIDER=resend` + `RESEND_API_KEY` to enable. Fires admin notification on contact submission.                                                                       |
| Push notifications    |   ✅   | `lib/push-notifications.ts`                                              | FCM via Firebase Admin `getMessaging().send()`. `sendPushToToken()`, `sendPushToSubscribers()` (queries `pushTokens` collection, deactivates stale tokens), `registerPushToken()`.                               |
| SMS notifications     |   ✅   | `lib/sms.ts`                                                             | Provider-agnostic `sendSms({to, body})`. Set `SMS_PROVIDER=twilio` (+ `TWILIO_*` vars) or `SMS_PROVIDER=vonage` (+ `VONAGE_*` vars). No-op when provider is unset.                                               |
| Health-check endpoint |   ✅   | `app/api/health/route.ts`                                                | `/api/health` returns `{ status: "ok", timestamp, version }`. Docker healthcheck updated to use it.                                                                                                              |

---

## 11. Performance

| Feature               | Status | Where                                                          | Notes                                                                                                                                                                                        |
| --------------------- | :----: | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Code splitting        |   ✅   | Next.js                                                        | Route-level automatic.                                                                                                                                                                       |
| Bundle analysis       |   ✅   | `next.config.ts`, `ANALYZE=true next build`                    | `@next/bundle-analyzer` wired; run `npm run analyze` to generate the treemap.                                                                                                                |
| Cache invalidation    |   ✅   | `revalidate` in routes; `revalidatePath()` in all admin routes | On-demand ISR via `revalidatePath()` called after every admin create/update/delete.                                                                                                          |
| Service worker / PWA  |   ❌   | —                                                              | No `next-pwa`.                                                                                                                                                                               |
| Offline support       |   ❌   | —                                                              | —                                                                                                                                                                                            |
| Critical CSS          |   ✅   | Next.js / Tailwind                                             | Tailwind extracts unused.                                                                                                                                                                    |
| Streaming SSR         |   ✅   | Next.js                                                        | Default in App Router.                                                                                                                                                                       |
| HTTP/2 / HTTP/3       |   ✅   | platform-dependent                                             | —                                                                                                                                                                                            |
| Edge runtime          |   🟡   | `proxy.ts`                                                     | Middleware runs on edge; route handlers default to Node.                                                                                                                                     |
| Database read caching |   ✅   | `lib/cached-data.ts`                                           | `unstable_cache` wrappers for all 10 public data fetchers (events, publications, downloads, partners, activities, deliverables, stats). Cache tag–based invalidation via `revalidatePath()`. |

---

## 12. Security

| Feature                           | Status | Where                                               | Notes                                                                                                                                                                    |
| --------------------------------- | :----: | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| HTTPS / HSTS                      |   ✅   | `next.config.ts:headers()`                          | `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` added via global headers.                                                                      |
| CSRF protection                   |   ✅   | `lib/csrf.ts`, `lib/api-guard.ts`                   | Double-submit cookie pattern: `__csrf` cookie set on login, verified as `x-csrf-token` header on all admin mutations.                                                    |
| XSS sanitisation                  |   ✅   | `lib/sanitize.ts`, admin event/publication routes   | `sanitizeHtml()` strips unknown tags, event handlers, and `javascript:` URLs from Quill content before Firestore write.                                                  |
| Content-Security-Policy           |   ✅   | `next.config.ts:headers()`                          | CSP + HSTS + X-Frame-Options + X-Content-Type-Options + Referrer-Policy + Permissions-Policy applied globally.                                                           |
| SQL injection                     |   ✅   | N/A                                                 | Firestore — no SQL.                                                                                                                                                      |
| Secrets management                |   ✅   | `.env`, build args                                  | `FIREBASE_PRIVATE_KEY` runtime-only; `NEXT_PUBLIC_*` baked at build.                                                                                                     |
| Encryption at rest                |   ✅   | Firebase                                            | Default for Firestore + Storage.                                                                                                                                         |
| Encryption in transit             |   ✅   | TLS                                                 | Platform-default.                                                                                                                                                        |
| Dependency vulnerability scanning |   ✅   | `.github/workflows/ci.yml`                          | `npm audit --audit-level=high` runs on every push/PR, blocking on high-severity findings.                                                                                |
| Penetration test report           |   ❌   | —                                                   | One-off external task.                                                                                                                                                   |
| DDoS protection                   |   🟡   | platform-dependent                                  | Cloudflare / Cloud Run defaults; not configured here.                                                                                                                    |
| Storage upload validation         |   ✅   | `app/api/admin/upload/route.ts`                     | Allowlist of 22 MIME types (images, video, PDF, Office docs, CSV, ZIP). Extension/MIME mismatch check. 50 MB size limit. Rejects unknown types before any Storage write. |
| Open redirect prevention          |   ✅   | `components/maintenance-content.tsx:safeReturnPath` | `returnTo` query param validated — must be a relative path, no `//` prefix, hostname must match origin.                                                                  |

---

## 13. Developer experience

| Feature                           | Status | Where                                          | Notes                                                                                                                                                                                                                                                                         |
| --------------------------------- | :----: | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TypeScript strict                 |   ✅   | `tsconfig.json`                                | —                                                                                                                                                                                                                                                                             |
| Type-safe content models          |   ✅   | `lib/types.ts`                                 | All Firestore docs are typed.                                                                                                                                                                                                                                                 |
| Modular CMS architecture          |   ✅   | `modules/`                                     | Profiles + manifests + registry. See `MODULES.md`.                                                                                                                                                                                                                            |
| Plugin system                     |   🟡   | module manifests                               | Modules are pluggable; no third-party plugin loader. Adding a module is still a code-change. Self-contained — register in `modules/manifests/`, add `ModuleId` to `modules/types.ts`, include in a profile.                                                                   |
| GraphQL API                       |   ❌   | —                                              | REST-only via App Router route handlers.                                                                                                                                                                                                                                      |
| Generated SDK / clients           |   ❌   | —                                              | No OpenAPI spec / generator.                                                                                                                                                                                                                                                  |
| Headless mode                     |   ✅   | `app/api/admin/*`, `next.config.ts`            | Admin API powers separate frontends via `Authorization: Bearer cms_…` tokens (`lib/api-token.ts`). CORS enabled for API routes when `CORS_ORIGIN` env var is set (comma-separated). Allowed headers: `Content-Type`, `Authorization`, `x-csrf-token`, `x-api-token`.          |
| CLI tools                         |   ✅   | `scripts/cli.ts`, `npm run cms`                | Unified CLI dispatcher: `npm run cms -- <command>`. Commands: `add-locale`, `seed`, `create-admin`, `sync-translations`, `db:export`, `db:import`, `db:restore`. Run `npm run cms -- --help` for full usage.                                                                  |
| Hot reload                        |   ✅   | `next dev`                                     | —                                                                                                                                                                                                                                                                             |
| Test infrastructure (unit)        |   ✅   | Vitest, `tests/unit`                           | —                                                                                                                                                                                                                                                                             |
| Test infrastructure (integration) |   ✅   | Vitest, `tests/integration`                    | API-level tests.                                                                                                                                                                                                                                                              |
| Test infrastructure (e2e)         |   ✅   | Playwright, `tests/e2e`                        | Smoke + accessibility + RBAC + revisions specs.                                                                                                                                                                                                                               |
| Coverage thresholds               |   ✅   | `vitest.config.ts`                             | 90% global, 95% on `lib/revision/**` and `app/api/**`.                                                                                                                                                                                                                        |
| Storybook / component docs        |   ✅   | `.storybook/`, `stories/`                      | Config for `@storybook/nextjs` framework + a11y + interactions addons. Stories for `Button`, `Badge`, `Card`, `Input`, `Switch`, `Tabs`, `Alert`, `Breadcrumbs`, `SocialShare` (9 components). Run `npx storybook@latest init` to install dev deps, then `npm run storybook`. |
| Component library / UI kit        |   ✅   | `components/ui/*`                              | shadcn/ui (Radix + Tailwind).                                                                                                                                                                                                                                                 |
| Design tokens                     |   ✅   | `app/globals.css`, `design-tokens/tokens.json` | OKLCH brand palette + spacing scale defined as CSS custom properties. Formal token registry in `design-tokens/tokens.json` (W3C / style-dictionary format) covering brand, semantic, light/dark semantic, chart, sidebar, and border-radius tokens.                           |
| Theme support / dark mode         |   ✅   | `next-themes`, `components/theme-provider.tsx` | —                                                                                                                                                                                                                                                                             |
| Accessibility tests               |   ✅   | `tests/e2e/accessibility.spec.ts`              | axe-core via Playwright.                                                                                                                                                                                                                                                      |
| Linting                           |   ✅   | `eslint.config.mjs`                            | next-eslint config.                                                                                                                                                                                                                                                           |
| Formatting                        |   ✅   | `.prettierrc`                                  | Prettier config shipped (semi=false, singleQuote=false, 100-char print width).                                                                                                                                                                                                |
| Pre-commit hooks                  |   ✅   | `.husky/pre-commit`, `lint-staged.config.mjs`  | Husky + lint-staged: runs ESLint --fix + Prettier on staged `.ts/.tsx` and formats JSON/CSS/YAML.                                                                                                                                                                             |
| CI workflow                       |   ✅   | `.github/workflows/ci.yml`                     | Runs lint + typecheck + unit/integration tests on push/PR. E2E job available when Firebase secrets configured.                                                                                                                                                                |

---

## 14. Integrations (drop-in)

| Service category                           | Status | Where                                 | Notes                                                                                                                                                     |
| ------------------------------------------ | :----: | ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auth — Firebase                            |   ✅   | `lib/admin.ts`, `lib/client.ts`       | Primary auth.                                                                                                                                             |
| Auth — Auth0 / Clerk / Supabase            |   ➕   | —                                     | Could replace Firebase Auth; would touch `lib/session.ts` + `lib/admin.ts`.                                                                               |
| Storage — Firebase Storage                 |   ✅   | `lib/storage.ts`                      | Primary.                                                                                                                                                  |
| Storage — S3 / GCS / R2                    |   ➕   | —                                     | Adapter swap.                                                                                                                                             |
| Email — none wired                         |   ➕   | —                                     | Add SendGrid / Resend / Mailgun in `lib/email.ts`.                                                                                                        |
| Analytics — first-party                    |   ✅   | `lib/analytics-server.ts`             | Firestore-backed.                                                                                                                                         |
| Analytics — GA4                            |   ✅   | `components/google-analytics.tsx`     | Trigger via env.                                                                                                                                          |
| Analytics — Vercel Analytics               |   ✅   | `@vercel/analytics`                   | Component included.                                                                                                                                       |
| Analytics — Plausible / Fathom             |   ➕   | —                                     | Drop in `<script>` in root layout.                                                                                                                        |
| Search — built-in                          |   ✅   | `app/api/search/route.ts`             | Firestore contains-style.                                                                                                                                 |
| Search — Algolia / Meilisearch / Typesense |   ➕   | —                                     | Replace `app/api/search/route.ts` body.                                                                                                                   |
| Translation — AI-powered                   |   ✅   | `app/api/admin/ai/translate/route.ts` | Claude-backed translation preserving HTML and `{variable}` placeholders.                                                                                  |
| AI — Anthropic Claude                      |   ✅   | `lib/ai/client.ts`                    | `callClaude(system, user, options)` fetch wrapper. Gracefully returns `null` when `ANTHROPIC_API_KEY` absent. Default model: `claude-haiku-4-5-20251001`. |
| AI — OpenAI Embeddings                     |   ✅   | `lib/embeddings.ts`                   | `generateEmbedding()` uses `text-embedding-3-small`; TF-IDF pseudo-embedding fallback when `OPENAI_API_KEY` absent.                                       |
| Maps — none wired                          |   ➕   | —                                     | `lib/settings.ts:mapCoordinates` field present, no map component.                                                                                         |
| CRM                                        |   ✅   | `lib/webhooks.ts`                     | `dispatchWebhook(event, payload)` fans out to configured endpoints. Contact submission fires `contact.submitted`.                                         |
| Slack notifications                        |   ✅   | `lib/webhooks.ts`                     | Same webhook system — configure Slack incoming webhook URL in Site Settings.                                                                              |
| Calendar / scheduling                      |   ❌   | —                                     | —                                                                                                                                                         |
| Payment / e-commerce                       |   ❌   | —                                     | Outside scope.                                                                                                                                            |

---

## 15. AI features (modern CMS expectations)

| Feature                       | Status | Where                                                                                            | Notes                                                                                                                                                 |
| ----------------------------- | :----: | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| AI-assisted writing           |   ✅   | `app/api/admin/ai/write/route.ts`, `components/quill-ai-toolbar.tsx`                             | 6 rewrite modes (improve, shorten, lengthen, simplify, professional, friendly). Quill AI toolbar shows suggestion preview with Apply/Discard buttons. |
| Auto-tagging                  |   ✅   | `lib/auto-tag.ts`, `app/api/admin/tags/suggest/route.ts`                                         | TF-IDF stop-word extractor ranks frequency. POST `{texts[], maxTags?}` → `{tags[]}`. No LLM required.                                                 |
| Image alt-text generation     |   ✅   | `app/api/admin/ai/alt-text/route.ts`                                                             | Claude vision API — POST `{imageUrl, context?}` → `{altText}`. Passes image URL in messages content array.                                            |
| Translation suggestions       |   ✅   | `app/api/admin/ai/translate/route.ts`                                                            | Claude-powered. Preserves HTML tags and `{variable}` placeholders. 10-locale support.                                                                 |
| Content summarisation         |   ✅   | `app/api/admin/ai/summarize/route.ts`                                                            | POST `{title, content, type}` → `{summary}`. Strips HTML before sending to Claude. 503 when no API key.                                               |
| SEO suggestions               |   ✅   | `app/api/admin/ai/seo/route.ts`                                                                  | POST `{title, content, type}` → `{metaTitle, metaDescription}`. Parses JSON from Claude response. 503 when no API key.                                |
| Semantic search               |   ✅   | `lib/embeddings.ts`, `app/api/search/semantic/route.ts`, `app/api/admin/search/reindex/route.ts` | OpenAI `text-embedding-3-small` with TF-IDF fallback. Cosine similarity over `contentEmbeddings` collection. Admin reindex scans 5 collections.       |
| RAG chatbot for site visitors |   ✅   | `app/api/chat/route.ts`, `components/chat-widget.tsx`                                            | Rate-limited 10/min. Embeds query → top-3 context from `contentEmbeddings` → Claude Haiku with context. Floating chat widget with message history.    |

---

## 16. Multi-site / multi-tenant

| Feature                           | Status | Notes                                                 |
| --------------------------------- | :----: | ----------------------------------------------------- | ------------------------------------------------------------------- |
| Single tenant                     |   ✅   | Default — one Firebase project per deployment.        |
| Multi-site (separate deployments) |   ✅   | Fork-the-template approach.                           |
| Multi-tenant in one deployment    |   ❌   | All collections are flat; no `tenantId` partitioning. |
| Per-tenant theming                |   ❌   | —                                                     |
| Custom domains per tenant         |   ❌   | —                                                     |
| White-labelling                   |   🟡   | `lib/settings.ts` env-driven defaults                 | Branding assets and copy are config; no in-app per-tenant branding. |

---

## 17. CMS-Template at a glance

### Strengths

- **Modular architecture** with clean small/medium/large profiles plus per-module overrides (`MODULES.md`).
- **Production-grade admin** — RBAC, revisions with diff/revert, audit logs, analytics dashboard, translation manager, maintenance mode.
- **Block-based dynamic pages** via 14 typed block types + the visual page builder.
- **Multi-language** with single-registry locale config, file + Firestore overrides, and a one-command locale scaffolder.
- **Strong test surface** — Vitest unit + integration + Playwright e2e + accessibility, with enforced coverage thresholds.
- **Firebase-first** — Auth, Firestore, Storage all wired and rule-protected.
- **Ready to deploy** — Standalone Docker build, env-driven config, multi-stage image.

### Notable gaps (highest leverage to add)

1. ~~**Email sending**~~ ✅ — `lib/email.ts` + Resend support wired into contact form.
2. ~~**CSP / security headers**~~ ✅ — full CSP + HSTS + security headers in `next.config.ts`.
3. ~~**Webhooks (outgoing)**~~ ✅ — `lib/webhooks.ts` HMAC-signed fan-out with delivery log.
4. ~~**Scheduled publishing**~~ ✅ — cron + `app/api/admin/publish-scheduled/route.ts`.
5. ~~**Media library**~~ ✅ — `app/api/admin/media/route.ts` paginated Storage listing.
6. **Search upgrade** — Firestore contains-search → Algolia / Meilisearch / Typesense. Semantic search via embeddings is now available as an alternative.
7. ~~**GDPR cookie banner**~~ ✅ — `components/gdpr-cookie-banner.tsx` in root layout.
8. ~~**AI helpers**~~ ✅ — full AI suite: alt-text, translate, summarise, SEO, write assist, semantic search, RAG chatbot.
9. ~~**CI workflow**~~ ✅ — `.github/workflows/ci.yml` with lint + typecheck + test.
10. ~~**Sentry / error tracking**~~ ✅ — `lib/sentry.ts` + `app/global-error.tsx` provider-agnostic wrapper.

### Architectural ceilings (would require bigger lifts)

- **GraphQL API** — currently REST-only.
- **Custom content types via UI** — adding a collection is a code change.
- **Real-time collaborative editing** — needs Yjs / Liveblocks layer.
- **Multi-tenant in one deployment** — every collection lacks a `tenantId`.
- **Field-level permissions** — RBAC is per-route / per-collection only.
- **SSO / SAML** — would need Identity Platform upgrade or alternate auth provider.

---

## How to extend this catalog

When you add a new module or feature:

1. Bump the relevant table row from ❌/🟡 to ✅.
2. Cite the file path so future readers can jump to the implementation.
3. If it's profile-gated, link to its module id (so `MODULES.md` and this
   doc stay in sync).
