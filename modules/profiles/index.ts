import type { ProfileName, ProfilePreset } from "../types";
import { smallProfile } from "./small";
import { mediumProfile } from "./medium";
import { largeProfile } from "./large";

export const PROFILES: Readonly<Record<ProfileName, ProfilePreset>> = {
  small: smallProfile,
  medium: mediumProfile,
  large: largeProfile,
};
