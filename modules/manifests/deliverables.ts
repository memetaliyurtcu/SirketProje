import type { ModuleManifest } from "../types";

export const deliverablesManifest: ModuleManifest = {
  id: "deliverables",
  name: "Deliverables",
  description: "Workstream-grouped project outputs / deliverables, configured in `lib/deliverables-config.ts`.",
  routes: {
    public: ["(public)/deliverables", "(public)/deliverables/[slug]"],
  },
};
