# Forking this template for a new project

This is a checklist for spinning up a new project / dissemination site
from `CMS-Template`. Aim is ~30 minutes of mechanical setup before you
can start filling in content.

## 1. Clone and rename

```bash
git clone https://github.com/<your-org>/CMS-Template.git my-project
cd my-project
rm -rf .git
git init && git add -A && git commit -m "Initial scaffold from CMS-Template"
```

Update `package.json`:
- `"name"` — set to your project slug (kebab-case)
- `"version"` — reset to `0.1.0` if you want a fresh history

## 2. Wire up Firebase

1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com).
2. Enable **Authentication** → Email/Password.
3. Create a **Firestore** database (production mode). Paste
   `firestore.rules` into the Rules tab.
4. Enable **Storage**. Paste `storage.rules`. Note the bucket name and
   put it into `firebase.json` (`storage[].bucket`).
5. Generate a service-account key (Project settings → Service accounts).
6. Copy `.env.example` → `.env` and fill in:
   - `NEXT_PUBLIC_FIREBASE_*` (client SDK)
   - `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`,
     `FIREBASE_STORAGE_BUCKET` (Admin SDK)
   - `NEXT_PUBLIC_SITE_URL`, `SESSION_SECRET`, optional branding env vars

```bash
npm install
npm run dev
```

## 3. Create an admin user

```bash
EMAIL=admin@yourdomain.com PASSWORD=changeme \
  ROLE=admin DISPLAY_NAME="Admin" \
  npm run admin:create
```

Or, if the Auth user already exists (e.g. created in the Firebase Console):

```bash
ADMIN_UID=<firebase-auth-uid> ADMIN_EMAIL=admin@yourdomain.com \
  npx tsx scripts/create-admin-doc.ts
```

Log in at `/admin/login`.

## 4. Branding

Drop your assets into `public/branding/` — at minimum:
- `logo.png`            (used by the header / hero)
- `logo-transparent.png` (used in card watermarks)
- `partner-placeholder.svg` (fallback for partner cards before logos load)

Then visit `/admin/settings` to set site name, tagline, contact, social
links, project metadata, and primary colour. These overrides live in
Firestore (`siteSettings/general`) and trump the env defaults in
`lib/settings.ts`.

## 5. Locales

The template ships with English only. Add languages with:

```bash
npm run locale:add -- de German Deutsch 🇩🇪
npm run locale:add -- it Italian Italiano 🇮🇹
npm run locale:add -- ar Arabic العربية 🇸🇦 rtl
```

The script:
1. Adds a row to `LOCALES` in `i18n/config.ts`
2. Regenerates the matcher in `proxy.ts`
3. Creates `messages/<code>.json` from `en.json`, with every string
   prefixed `[TODO:<code>]` so you can grep for what's missing

## 6. Content model

Edit content from the admin CMS — no code changes needed:

| Section | URL | Firestore collection |
|---|---|---|
| Partners | `/admin/partners` | `partners` |
| Events | `/admin/events` | `events` |
| Publications | `/admin/publications` | `publications` |
| Downloads | `/admin/downloads` | `downloads` |
| Project activities | `/admin/project-activity` | `projectActivities` |
| Pages (block-based) | `/admin/pages` | `sitePages` |
| Translations | `/admin/i18n` | `i18n` |
| Settings | `/admin/settings` | `siteSettings` |

For an empty Firestore, run `npm run seed` to insert one placeholder
document per collection so the public site renders something.

## 7. Pick a CMS size

Edit `cms.config.ts`:

```ts
profile: "large",   // small | medium | large
```

| Profile | When to pick |
|---|---|
| `small`  | Marketing / landing site. Public pages only, no admin CMS. |
| `medium` | Project site with editor-managed content. CRUD admin, no revisions / analytics / page-builder. |
| `large`  | Full enterprise — every module on (template default). |

Per-module and per-feature overrides go in the same file. See
**[MODULES.md](./MODULES.md)** for the full catalogue.

## 8. Configuration files to review

- `i18n/config.ts` — locale registry (single source of truth)
- `lib/settings.ts` — env-driven default settings
- `lib/deliverables-config.ts` — three placeholder workstreams + outputs;
  rename / replace per project
- `config/featured-activities.ts` — homepage tile config (free-form, can
  add or remove slots)
- `firebase.json` — set the storage bucket name
- `firestore.rules` / `storage.rules` — review and tighten if you add
  collections
- `Dockerfile` / `docker-compose.yml` / `push-to-dockerhub.ps1` — set
  `DOCKER_IMAGE_NAME` env var or edit defaults

## 9. Optional cleanup

If you don't need them:
- `app/[locale]/(public)/deliverables/` — drop if your project doesn't
  publish numbered outputs
- `components/react-page-*` — drop if you don't use the visual page editor
- `tests/` — slim down the smoke suite to the routes you keep

## 10. Reset the README

Replace `README.md` with your project's actual description, partner
list, funding info, and license terms.

## 11. CI / hosting

- The repo has no CI by default — wire up your provider against
  `npm run lint && npm run typecheck && npm test`.
- The `Dockerfile` builds a standalone Next.js bundle suitable for
  Plesk, Portainer, Cloud Run, Fly.io, etc. Health-check `/api/health`
  if you wire one up.
