import type { ModuleManifest } from "../types";

export const pagesManifest: ModuleManifest = {
  id: "pages",
  name: "Dynamic CMS pages",
  description: "Block-based dynamic pages stored in `sitePages`. Required by the page builder.",
  routes: {
    api: ["api/admin/pages", "api/admin/pages/[id]"],
  },
  collections: ["sitePages"],
};
