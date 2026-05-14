# CMS-Template

A production-grade, multi-language CMS starter for project and dissemination sites — derived from a working Erasmus+ deployment and stripped of project-specific content. Fork it, rename it, point it at a Firebase project, and start editing.

**Stack:** Next.js 16 · React 19 · TypeScript · Firebase (Auth / Firestore / Storage) · next-intl · shadcn/ui · Tailwind v4 · Vitest · Playwright

---

## What you get

### Public site

- App Router with locale-prefixed routes under `app/[locale]/(public)/`
- Pages: home, about-project, partners, deliverables, events, publications, downloads, contact, project-activity, privacy/terms, maintenance
- Block-based page renderer — 14 typed block types (hero, rich-text, gallery, stats, partners grid, CTA, events grid, downloads grid, publications grid, timeline, cards grid, metrics grid, project-activity grid)
- Visual page builder (`@react-page/editor`) and Quill rich-text editor, both feature-flag gated
- next-intl i18n driven by a single registry in `i18n/config.ts`
- Light / dark mode theming with 6 built-in color palettes and custom theme creation
- Print stylesheet, RSS feed, sitemap, robots.txt, hreflang tags, JSON-LD structured data
- GDPR cookie consent banner, social share buttons, breadcrumbs

### Admin CMS (`/admin`)

- Firebase Auth — email/password and Google Sign-In
- Two-factor authentication (TOTP, RFC 6238, no external deps)
- Role-based access: `admin` (full) and `editor` (create + edit, no delete or user management)
- CRUD panels for partners, events, publications, downloads, project activities, CMS pages, contact messages, users
- **Theme palette manager** — activate one of 6 presets or build custom themes from two hex colors with a live component preview
- Translation manager — edit per-locale strings, sync to/from Firestore, AI-assisted translation (Claude)
- Revision history — Git-like diffs, revert to any snapshot
- Analytics dashboard — KPI cards, Recharts charts, top content, world map, funnel analysis, Core Web Vitals
- Audit log viewer — every admin mutation logged
- Maintenance mode toggle — proxy-level gate, admins bypass automatically
- AI suite: writing assistant, auto-tagging, alt-text generation, content summarization, SEO suggestions
- RAG chatbot for site visitors (embeddings + Claude Haiku)
- Content locking, scheduled publishing, bulk actions, editorial review workflow
- API tokens for headless / external client access
- IP allow/blocklist, CSRF protection, rate limiting, XSS sanitization

### Infrastructure

- HTTP-only `__session` cookie, server-verified via Admin SDK (`lib/session.ts`)
- Firestore + Storage security rules (`firestore.rules` / `storage.rules`)
- Multi-stage Dockerfile → Next.js standalone bundle
- Vitest unit + integration suites, Playwright e2e tests, Storybook
- CI workflow (lint, typecheck, tests) via GitHub Actions

---

## Prerequisites

| Requirement      | Version                            |
| ---------------- | ---------------------------------- |
| Node.js          | 18 LTS or 20 LTS (recommended)     |
| npm              | 10+                                |
| Firebase project | Auth + Firestore + Storage enabled |

---

## Firebase project setup

Complete this before running `npm run dev`. All steps are in the [Firebase Console](https://console.firebase.google.com).

### 1. Create a Firebase project

1. Click **Add project** → enter a name → disable Google Analytics if not needed → **Create project**.

### 2. Enable Authentication

1. Left sidebar → **Build → Authentication** → **Get started**.
2. **Sign-in method** tab → **Email/Password** → toggle **Enable** → **Save**.
3. _(Optional)_ **Google** → toggle **Enable** → add a support email → **Save**.

### 3. Create the Firestore database

1. Left sidebar → **Build → Firestore Database** → **Create database**.
2. Choose **Start in production mode** → select your region → **Done**.
3. Open the **Rules** tab, replace the default content with the contents of `firestore.rules`, and **Publish**.

### 4. Enable Storage

1. Left sidebar → **Build → Storage** → **Get started**.
2. Start in **production mode** → choose a region → **Done**.
3. Open the **Rules** tab, replace defaults with `storage.rules`, and **Publish**.
4. Update `firebase.json` — change `storage[0].bucket` to match your bucket (shown on the Storage page, e.g. `your-project.firebasestorage.app`).

### 5. Get your web app credentials

1. **Project settings** (gear icon) → **General** tab → scroll to **Your apps**.
2. Click the **</>** icon (Web) → register an app name → **Register app**.
3. Copy the `firebaseConfig` object — these become your `NEXT_PUBLIC_FIREBASE_*` env vars.

### 6. Generate the Admin SDK service account key

1. **Project settings → Service accounts** tab.
2. Click **Generate new private key** → confirm → a JSON file downloads.
3. Open the JSON. Map the fields:

   | JSON field     | Env var                 |
   | -------------- | ----------------------- |
   | `project_id`   | `FIREBASE_PROJECT_ID`   |
   | `client_email` | `FIREBASE_CLIENT_EMAIL` |
   | `private_key`  | `FIREBASE_PRIVATE_KEY`  |

4. The `private_key` value is a multi-line PEM string. In `.env` it must be on a **single line** with literal `\n` escapes:

   ```
   FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEv...\n-----END PRIVATE KEY-----\n"
   ```

   Keep the surrounding double-quotes.

### 7. Deploy rules and indexes via CLI (optional but recommended)

```bash
# Unix / Windows PowerShell (same command)
npx firebase-tools login
npx firebase-tools deploy --only firestore:rules,firestore:indexes,storage
```

> The CLI reads `firebase.json` in the project root. Make sure `storage[0].bucket` matches your actual bucket before deploying.
> Composite indexes take 1–5 minutes to build after deploy — Firestore Console → **Indexes** tab shows the build status.

---

## Quick start

### Unix / macOS / Linux (bash)

```bash
git clone <repo-url> my-project
cd my-project
npm install
cp .env.example .env       # then fill in Firebase values — see above
npm run dev                # http://localhost:3000
```

### Windows (PowerShell)

```powershell
git clone <repo-url> my-project
cd my-project
npm install
Copy-Item .env.example .env   # then fill in Firebase values — see above
npm run dev                   # http://localhost:3000
```

---

## Environment variables

Copy `.env.example` to `.env` and fill in the values below. Lines marked **required** will cause a startup error or silent fallback if missing; **optional** lines enable additional features.

### Firebase — required

| Variable                                   | Description                                                      |
| ------------------------------------------ | ---------------------------------------------------------------- |
| `NEXT_PUBLIC_FIREBASE_API_KEY`             | Web API key (from Firebase Console → Project settings → General) |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`         | e.g. `your-project.firebaseapp.com`                              |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID`          | Firebase project ID                                              |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`      | e.g. `your-project.appspot.com`                                  |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Found in app config                                              |
| `NEXT_PUBLIC_FIREBASE_APP_ID`              | Found in app config                                              |
| `FIREBASE_PROJECT_ID`                      | Same as above (server-only)                                      |
| `FIREBASE_CLIENT_EMAIL`                    | Service account email                                            |
| `FIREBASE_PRIVATE_KEY`                     | PEM key, single-line with `\n` escapes, wrapped in double-quotes |
| `FIREBASE_STORAGE_BUCKET`                  | Same bucket as public var                                        |

### Site identity — required

| Variable                       | Default            | Description                                                                      |
| ------------------------------ | ------------------ | -------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`         | —                  | Full URL, e.g. `https://your-domain.com`. Used for canonical links and hreflang. |
| `NEXT_PUBLIC_SITE_NAME`        | `Project Name`     | Used in metadata and the admin panel header.                                     |
| `NEXT_PUBLIC_SITE_TAGLINE`     | `Project tagline`  | Hero tagline fallback.                                                           |
| `NEXT_PUBLIC_SITE_DESCRIPTION` | _(placeholder)_    | Fallback meta description.                                                       |
| `NEXT_PUBLIC_CONTACT_EMAIL`    | `info@example.com` | Contact page and admin notifications.                                            |

### Sessions & security — required

| Variable         | Description                                                            |
| ---------------- | ---------------------------------------------------------------------- |
| `SESSION_SECRET` | 32+ character random string — signs the `__session` cookie.            |
| `SECURE_COOKIES` | `true` in production, `false` for local HTTP dev.                      |
| `CRON_SECRET`    | 32+ character random string — protects the scheduled-publish endpoint. |

### Optional — enhanced features

| Variable                                   | Feature                                                                            |
| ------------------------------------------ | ---------------------------------------------------------------------------------- |
| `FIREBASE_DATABASE_ID`                     | Use a non-default Firestore database (default: `(default)`)                        |
| `NEXT_PUBLIC_PROJECT_TITLE`                | Pre-fills project title in settings                                                |
| `NEXT_PUBLIC_FUNDING_PROGRAM`              | Pre-fills funding program in settings                                              |
| `NEXT_PUBLIC_SENTRY_DSN`                   | Activates Sentry error tracking (also requires `npm install @sentry/nextjs`)       |
| `WEBHOOK_SECRET`                           | HMAC secret for outgoing webhooks                                                  |
| `MAILCHIMP_API_KEY` + `MAILCHIMP_LIST_ID`  | Forwards newsletter signups to Mailchimp                                           |
| `EMAIL_PROVIDER=resend` + `RESEND_API_KEY` | Enables email sending from contact form                                            |
| `EMAIL_FROM`                               | From address for admin notifications                                               |
| `ADMIN_NOTIFY_EMAIL`                       | Receives contact form submissions                                                  |
| `HCAPTCHA_SECRET_KEY`                      | Activates hCaptcha on the contact form                                             |
| `ANTHROPIC_API_KEY`                        | Enables AI features (writing assist, summarize, SEO, translate, alt-text, chatbot) |
| `OPENAI_API_KEY`                           | OpenAI embeddings for semantic search (falls back to TF-IDF if absent)             |
| `DOCKER_IMAGE_NAME` + `DOCKER_TAG`         | Used by `push-to-dockerhub.ps1`                                                    |

---

## First admin user

### Unix / macOS / Linux

```bash
EMAIL=admin@yourdomain.com \
  PASSWORD=changeme \
  ROLE=admin \
  DISPLAY_NAME="Admin" \
  npm run admin:create
```

### Windows (PowerShell)

```powershell
$env:EMAIL="admin@yourdomain.com"
$env:PASSWORD="changeme"
$env:ROLE="admin"
$env:DISPLAY_NAME="Admin"
npm run admin:create
```

This creates the Firebase Auth user and the `adminUsers/{uid}` Firestore document in one step.

If the Auth user already exists (e.g. created via the Firebase Console):

```bash
# Unix
ADMIN_UID=<uid> ADMIN_EMAIL=admin@yourdomain.com \
  ADMIN_NAME="Admin" ADMIN_ROLE=admin \
  npx tsx scripts/create-admin-doc.ts
```

```powershell
# Windows PowerShell
$env:ADMIN_UID="<uid>"; $env:ADMIN_EMAIL="admin@yourdomain.com"
$env:ADMIN_NAME="Admin"; $env:ADMIN_ROLE="admin"
npx tsx scripts/create-admin-doc.ts
```

Or create the Firestore document manually in the Firebase Console — collection `adminUsers`, document ID = Auth UID:

```json
{
  "email": "admin@yourdomain.com",
  "displayName": "Admin",
  "role": "admin",
  "isActive": true
}
```

---

## Seed placeholder content

Populates one sample record per collection so the public site renders before real content is added. Idempotent.

```bash
npm run seed
```

---

## Sizing the CMS

The template ships three size profiles. One edit in `cms.config.ts`:

```ts
export const cmsConfig: CmsConfig = {
  profile: "medium", // "small" | "medium" | "large"
  modules: { add: [], remove: [] },
  features: { add: [], remove: [] },
}
```

| Profile  | Public sections                                   | Admin panels                                    | Features                                      |
| -------- | ------------------------------------------------- | ----------------------------------------------- | --------------------------------------------- |
| `small`  | home, project, contact, partners, downloads       | —                                               | maintenance-mode                              |
| `medium` | + events, publications, project-activities, pages | Full CMS + themes                               | audit-log, rich-text, maintenance-mode        |
| `large`  | + deliverables                                    | + i18n manager, audit log, analytics, revisions | + revisions, analytics-tracking, page-builder |

See **[MODULES.md](./MODULES.md)** for the full module catalogue and override pattern.

---

## Theme palette system

Six built-in color palettes ship out of the box: **Forest** (default), **Ocean**, **Sunset**, **Violet**, **Slate**, and **Rose**. Each has a full light and dark variant defined as OKLCH CSS custom properties.

### Switching themes via admin

Log in → **Themes** in the sidebar → click any preset to activate it. The site reloads with the new palette applied globally.

### Creating a custom theme

1. Click **New Theme** in the Themes panel.
2. Enter a name (the ID is auto-generated from it) and pick a primary and accent hex color.
3. The panel shows a live preview of Button, Badge, Input, Card, and swatch strip components.
4. Click **Create Theme** → activate it.

The custom theme is stored as a CSS variable token map in `siteSettings/general.appearance.customThemes`. On activation it is injected as a `<style>` tag in the root layout.

### Adding a palette in CSS

If you want to hard-code an extra palette without using the admin UI, add `.theme-<name>` and `.dark.theme-<name>` classes to `app/globals.css` following the pattern of the existing presets, then reference the ID from `siteSettings`.

---

## Firestore indexes

All composite indexes are declared in `firestore.indexes.json` (referenced by `firebase.json`). Deploy them once after creating your Firebase project:

```bash
# Unix / Windows PowerShell (same command)
npx firebase-tools deploy --only firestore:indexes
```

The file covers 18 indexes across 8 collections. Each one maps to a specific query pattern in the codebase:

| Collection       | Fields                                         | Query                              |
| ---------------- | ---------------------------------------------- | ---------------------------------- |
| `partners`       | status ▲ · order ▲                             | public partners list               |
| `publications`   | status ▲ · year ▼                              | public publications list           |
| `publications`   | slug ▲ · status ▲                              | publication detail page            |
| `publications`   | status ▲ · publishAt ▲                         | scheduled publisher                |
| `downloads`      | status ▲ · createdAt ▼                         | public downloads list              |
| `downloads`      | status ▲ · category ▲ · createdAt ▼            | downloads filtered by category     |
| `deliverables`   | status ▲ · date ▼                              | public deliverables list           |
| `events`         | status ▲ · date ▼                              | public events list                 |
| `events`         | slug ▲ · status ▲                              | event detail page                  |
| `events`         | status ▲ · publishAt ▲                         | scheduled publisher                |
| `revisions`      | targetType ▲ · targetId ▲ · timestamp ▼        | revision history per document      |
| `revisions`      | actorUid / targetType / action ▲ · timestamp ▼ | revision queries with filters      |
| `auditLogs`      | targetType / actorUid ▲ · timestamp ▼          | audit log viewer filters           |
| `tags`           | category ▲ · name ▲                            | tags filtered by category          |
| `publicComments` | status ▲ · createdAt ▲                         | public comments (collection group) |

If Firestore throws `FAILED_PRECONDITION: The query requires an index` for a query not listed above, copy the URL from the error message — it pre-fills the Console form for that exact index.

---

## Add a locale

```bash
# Unix
npm run locale:add -- de German Deutsch 🇩🇪

# Windows PowerShell
npm run locale:add -- de German Deutsch 🇩🇪
```

The script updates `i18n/config.ts`, regenerates the middleware matcher in `proxy.ts`, and scaffolds `messages/de.json` from `en.json`. Then translate the `[TODO:de]` strings — either directly in the JSON file or via the admin translation manager at `/admin/i18n`.

---

## Development

### Commands — Unix and Windows (both work identically)

```bash
npm run dev                  # next dev → http://localhost:3000
npm run build                # next build (standalone output)
npm run start                # next start
npm run lint                 # eslint via next lint
npm run typecheck            # tsc --noEmit
npm run analyze              # bundle size treemap (ANALYZE=true next build)
```

### Tests

```bash
npm test                     # vitest run (unit + integration)
npm run test:unit            # vitest run --dir tests/unit
npm run test:integration     # vitest run --dir tests/integration
npm run test:coverage        # 90% global threshold; 95% on lib/revision/** and app/api/**
npm run test:e2e             # playwright (auto-starts dev server)
npm run test:e2e:ui          # playwright in UI mode
```

Run a single file:

```bash
npx vitest run tests/unit/lib/revision/diff.test.ts
npx playwright test tests/e2e/admin.spec.ts -g "login"
```

### Storybook

```bash
npx storybook@latest init    # first-time only — installs dev deps
npx storybook dev -p 6006
```

---

## Scripts reference

All scripts read `.env` via `dotenv` and can be run with `npx tsx` or through the unified CLI:

```bash
npm run cms -- --help        # list all commands
```

| Script                         | npm shorthand          | Description                                       |
| ------------------------------ | ---------------------- | ------------------------------------------------- |
| `scripts/create-admin-user.ts` | `npm run admin:create` | Create Firebase Auth user + Firestore admin doc   |
| `scripts/seed-template.ts`     | `npm run seed`         | Seed one sample record per collection             |
| `scripts/add-locale.ts`        | `npm run locale:add`   | Scaffold a new locale                             |
| `scripts/export-firestore.ts`  | `npm run db:export`    | Dump all collections to timestamped JSON          |
| `scripts/import-csv.ts`        | `npm run db:import`    | Batch-import a CSV into a collection              |
| `scripts/restore-firestore.ts` | _(via cms CLI)_        | Restore from a JSON export (supports `--dry-run`) |
| `scripts/sync-translations.ts` | _(via cms CLI)_        | Push local `messages/*.json` to Firestore         |

---

## Deploy

### Docker — Unix

```bash
DOCKER_IMAGE_NAME=your-org/your-site DOCKER_TAG=v1.0.0 npm run docker:push
docker compose up -d
```

### Docker — Windows (PowerShell)

```powershell
$env:DOCKER_IMAGE_NAME="your-org/your-site"
$env:DOCKER_TAG="v1.0.0"
npm run docker:push          # runs push-to-dockerhub.ps1
docker compose up -d
```

**Build-arg vs runtime env:** `NEXT_PUBLIC_*` vars are baked into the client bundle at build time — pass them as `--build-arg` in the Dockerfile or in `docker-compose.yml`'s `build.args`. Admin SDK secrets (`FIREBASE_PRIVATE_KEY`, `SESSION_SECRET`, etc.) are server-only — pass them as container environment variables, not as build args.

### Manual (no Docker)

```bash
npm run build
npm run start
```

---

## Forking for a new project

See **[TEMPLATE.md](./TEMPLATE.md)** for the full checklist: renaming, branding assets, Firebase project wiring, locale setup, Docker image name, and what to delete.

---

## Notes

- **Next.js 16 is in use.** APIs and conventions differ from earlier versions. Read `node_modules/next/dist/docs/` before reaching for framework features. The middleware entry-point is **`proxy.ts`**, not `middleware.ts`.
- **Path alias:** `@/*` resolves to the project root (no `src/` layer).
- **No Firebase in dev?** The app starts cleanly without Firebase credentials — all data functions return empty arrays or defaults, and no errors are thrown. Set up Firebase when you are ready to test real content.
- **`FIREBASE_PRIVATE_KEY` gotcha:** The PEM block must be a single line in `.env` with literal `\n` for each newline. Copy the value exactly as it appears in the service-account JSON, wrap it in double-quotes, and do not strip the `\n` sequences.
- **Firestore indexes:** All required composite indexes are declared in `firestore.indexes.json` and deployed with `npx firebase-tools deploy --only firestore:indexes`. See the **Firestore indexes** section above for the full table. If you add a new compound query and hit `FAILED_PRECONDITION`, the error message contains a direct Console URL to create the missing index.
- **Security rules must be deployed.** The template ships `firestore.rules` and `storage.rules`. Until you deploy them to your project, the default rules (deny all or allow all) apply. Use the Firebase CLI or the Console Rules tab.
- **Admin mutations require CSRF.** Every state-changing admin API call must include an `x-csrf-token` header matching the `__csrf` cookie set at login. The exported `client` from `lib/api-client.ts` handles this automatically via its request interceptor — use it instead of bare `axios` in admin pages.
