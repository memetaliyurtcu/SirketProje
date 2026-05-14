import type { ProfilePreset } from "../types";

/**
 * Landing-page profile. Public site only — no admin panel, no CMS.
 * Content is edited in code (messages/*.json + Firestore via console).
 *
 * Add `admin-core` + the per-collection admin modules in cms.config.ts
 * if you need the admin UI without going to medium.
 */
export const smallProfile: ProfilePreset = {
  name: "small",
  modules: [
    "home",
    "our-project",
    "contact",
    "partners",
    "downloads",
  ],
  features: ["maintenance-mode"],
};
