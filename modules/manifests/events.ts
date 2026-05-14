import type { ModuleManifest } from "../types";

export const eventsManifest: ModuleManifest = {
  id: "events",
  name: "Events",
  description: "Public events listing and per-event detail pages with galleries.",
  routes: {
    public: ["(public)/events", "(public)/events/[slug]"],
  },
  collections: ["events"],
};
