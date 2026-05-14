import type { ModuleManifest } from "../types";

export const partnersManifest: ModuleManifest = {
  id: "partners",
  name: "Partners",
  description: "Public partner directory with country / role / contribution chips.",
  routes: {
    public: ["(public)/partners"],
  },
  collections: ["partners"],
};
