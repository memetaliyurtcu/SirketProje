import type { ModuleManifest } from "../types";

export const ourProjectManifest: ModuleManifest = {
  id: "our-project",
  name: "About / Our project",
  description: "Public 'About the project' pages: overview, goals, partners summary.",
  routes: {
    public: ["(public)/our-project", "(public)/our-project/goals", "(public)/our-project/partners"],
  },
};
