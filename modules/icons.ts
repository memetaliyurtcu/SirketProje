/**
 * Icon name → component lookup used by the registry-driven sidebar.
 * Manifests reference icons by string so they stay serialisable; this
 * map turns those strings into renderable lucide-react components.
 *
 * Add an entry whenever you reference a new icon from a manifest.
 */

import {
  BarChart,
  BookOpen,
  Calendar,
  CalendarDays,
  Download,
  FileText,
  GitBranch,
  History,
  Languages,
  LayoutDashboard,
  MessageSquare,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";

export const ICONS: Record<string, LucideIcon> = {
  BarChart,
  BookOpen,
  Calendar,
  CalendarDays,
  Download,
  FileText,
  GitBranch,
  History,
  Languages,
  LayoutDashboard,
  MessageSquare,
  Settings,
  Users,
};

export function getIcon(name: string): LucideIcon {
  return ICONS[name] ?? FileText;
}
