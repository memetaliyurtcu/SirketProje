import type { ModuleManifest } from "../types";

export const publicationsManifest: ModuleManifest = {
  id: "publications",
  name: "Publications",
  description: "Listing and per-paper detail pages for journal articles, conference papers, reports.",
  routes: {
    public: ["(public)/publications", "(public)/publications/[slug]"],
  },
  collections: ["publications"],
};
