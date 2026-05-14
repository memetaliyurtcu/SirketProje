import {
  Sparkles,
  Layers,
  BookOpen,
  type LucideIcon,
} from "lucide-react";

/**
 * Workstream categories grouping the project's outputs.
 *
 * Free-form string so each project can use its own taxonomy. Add or rename
 * entries by editing WORKSTREAM_CATEGORIES below — the rest of the app
 * derives from it.
 */
export type WorkstreamCategory = string;

/**
 * Deliverable item configuration
 */
export interface DeliverableItem {
  /** Unique identifier */
  id: string;
  /** i18n key for title */
  titleKey: string;
  /** i18n key for description */
  descKey: string;
  /** Anchor ID for hash navigation */
  anchorId: string;
  /** Href to deliverables page section (with hash) */
  deliverablesHref: string;
  /** Href to dedicated project activity page */
  projectActivityHref: string;
  /** Icon name for the item */
  iconName: string;
  /** Preview images (4 max for grid) */
  images: string[];
  /** Tags/labels */
  tags: string[];
  /** Source report references for content */
  sources: string[];
  /** Workstream category */
  workstream: WorkstreamCategory;
  /** Is content work-in-progress */
  isWip: boolean;
  /**
   * Download asset-families to render inline on this item card on /deliverables.
   * These get lifted out of the generic sub-category grid so lonely 1-language
   * handbooks don't sit as orphan cards under their workstream.
   */
  attachedAssetFamilies?: string[];
}

/**
 * Workstream category configuration
 */
export interface WorkstreamConfig {
  id: WorkstreamCategory;
  titleKey: string;
  descKey: string;
  icon: LucideIcon;
}

/**
 * Workstream categories — three placeholder slots. Rename, add, or remove
 * entries to reflect your project's outputs. i18n keys are looked up under
 * `deliverables.workstreams.<id>.{title,desc}` in messages/<locale>.json.
 */
export const WORKSTREAM_CATEGORIES: WorkstreamConfig[] = [
  {
    id: "output-one",
    titleKey: "deliverables.workstreams.outputOne.title",
    descKey: "deliverables.workstreams.outputOne.desc",
    icon: Sparkles,
  },
  {
    id: "output-two",
    titleKey: "deliverables.workstreams.outputTwo.title",
    descKey: "deliverables.workstreams.outputTwo.desc",
    icon: Layers,
  },
  {
    id: "output-three",
    titleKey: "deliverables.workstreams.outputThree.title",
    descKey: "deliverables.workstreams.outputThree.desc",
    icon: BookOpen,
  },
];

const PLACEHOLDER_IMAGE = "/placeholder.svg";
const placeholderImages = [
  PLACEHOLDER_IMAGE,
  PLACEHOLDER_IMAGE,
  PLACEHOLDER_IMAGE,
  PLACEHOLDER_IMAGE,
];

/**
 * Project deliverables — three placeholder items, one per workstream.
 * Replace images, tags, and i18n keys per project; use the admin CMS for
 * any data that should be editable without redeploying.
 */
export const DELIVERABLE_ITEMS: DeliverableItem[] = [
  {
    id: "output-one",
    titleKey: "deliverables.items.outputOne.title",
    descKey: "deliverables.items.outputOne.desc",
    anchorId: "output-one",
    deliverablesHref: "/deliverables#output-one",
    projectActivityHref: "/deliverables",
    iconName: "Sparkles",
    images: placeholderImages,
    tags: [],
    sources: [],
    workstream: "output-one",
    isWip: false,
  },
  {
    id: "output-two",
    titleKey: "deliverables.items.outputTwo.title",
    descKey: "deliverables.items.outputTwo.desc",
    anchorId: "output-two",
    deliverablesHref: "/deliverables#output-two",
    projectActivityHref: "/deliverables",
    iconName: "Layers",
    images: placeholderImages,
    tags: [],
    sources: [],
    workstream: "output-two",
    isWip: false,
  },
  {
    id: "output-three",
    titleKey: "deliverables.items.outputThree.title",
    descKey: "deliverables.items.outputThree.desc",
    anchorId: "output-three",
    deliverablesHref: "/deliverables#output-three",
    projectActivityHref: "/deliverables",
    iconName: "BookOpen",
    images: placeholderImages,
    tags: [],
    sources: [],
    workstream: "output-three",
    isWip: false,
  },
];

/**
 * Get deliverable items by workstream
 */
export function getItemsByWorkstream(
  workstream: WorkstreamCategory,
): DeliverableItem[] {
  return DELIVERABLE_ITEMS.filter((item) => item.workstream === workstream);
}

/**
 * Get deliverable item by ID
 */
export function getDeliverableById(id: string): DeliverableItem | undefined {
  return DELIVERABLE_ITEMS.find((item) => item.id === id);
}

/**
 * Get all items grouped by workstream
 */
export function getItemsGroupedByWorkstream(): Map<
  WorkstreamCategory,
  DeliverableItem[]
> {
  const grouped = new Map<WorkstreamCategory, DeliverableItem[]>();

  for (const category of WORKSTREAM_CATEGORIES) {
    grouped.set(category.id, getItemsByWorkstream(category.id));
  }

  return grouped;
}
