import type { ModuleManifest } from "../types";

export const homeManifest: ModuleManifest = {
  id: "home",
  name: "Home page",
  description: "Public landing page with hero, featured sections, and CTAs.",
  routes: {
    public: ["(public)/page"],
  },
};
