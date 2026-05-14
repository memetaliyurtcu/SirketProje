import type { ModuleManifest } from "../types";

export const downloadsManifest: ModuleManifest = {
  id: "downloads",
  name: "Downloads",
  description: "Public catalog of downloadable assets (PDFs, files) with download tracking.",
  routes: {
    public: ["(public)/downloads"],
    api: ["api/downloads/track"],
  },
  collections: ["downloads"],
};
