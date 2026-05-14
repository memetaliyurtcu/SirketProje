import type { ModuleManifest } from "../types";

export const projectActivitiesManifest: ModuleManifest = {
  id: "project-activities",
  name: "Project activities",
  description: "Hierarchy of project activities: TPMs, multiplier events, training workshops, with sub-pages.",
  routes: {
    public: [
      "(public)/project-activity",
      "(public)/project-activity/[slug]",
      "(public)/project-activity/dissemination",
      "(public)/project-activity/dissemination/multiplier-events",
      "(public)/project-activity/dissemination/training-workshops",
      "(public)/project-activity/tpm",
    ],
  },
  collections: ["projectActivities"],
};
