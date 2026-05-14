import type { ModuleManifest } from "../types";

export const contactManifest: ModuleManifest = {
  id: "contact",
  name: "Contact form",
  description: "Public contact page with rate-limited honeypot-protected form. Submissions land in `contactMessages`.",
  routes: {
    public: ["(public)/contact"],
    api: ["api/contact"],
  },
  collections: ["contactMessages"],
};
