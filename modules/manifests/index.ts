import type { ModuleId, ModuleManifest } from "../types"
import { coreManifest } from "./core"
import { homeManifest } from "./home"
import { ourProjectManifest } from "./our-project"
import { contactManifest } from "./contact"
import { partnersManifest } from "./partners"
import { eventsManifest } from "./events"
import { publicationsManifest } from "./publications"
import { downloadsManifest } from "./downloads"
import { projectActivitiesManifest } from "./project-activities"
import { deliverablesManifest } from "./deliverables"
import { pagesManifest } from "./pages"
import { adminCoreManifest } from "./admin-core"
import { adminDashboardManifest } from "./admin-dashboard"
import { adminUsersManifest } from "./admin-users"
import { adminMessagesManifest } from "./admin-messages"
import { adminSettingsManifest } from "./admin-settings"
import { adminThemesManifest } from "./admin-themes"
import { adminI18nManifest } from "./admin-i18n"
import { adminAuditManifest } from "./admin-audit"
import { adminAnalyticsManifest } from "./admin-analytics"
import { adminRevisionsManifest } from "./admin-revisions"
import { adminPartnersManifest } from "./admin-partners"
import { adminEventsManifest } from "./admin-events"
import { adminPublicationsManifest } from "./admin-publications"
import { adminDownloadsManifest } from "./admin-downloads"
import { adminProjectActivitiesManifest } from "./admin-project-activities"
import { adminPagesManifest } from "./admin-pages"

export const ALL_MANIFESTS: ReadonlyArray<ModuleManifest> = [
  coreManifest,
  homeManifest,
  ourProjectManifest,
  contactManifest,
  partnersManifest,
  eventsManifest,
  publicationsManifest,
  downloadsManifest,
  projectActivitiesManifest,
  deliverablesManifest,
  pagesManifest,
  adminCoreManifest,
  adminDashboardManifest,
  adminUsersManifest,
  adminMessagesManifest,
  adminSettingsManifest,
  adminThemesManifest,
  adminI18nManifest,
  adminAuditManifest,
  adminAnalyticsManifest,
  adminRevisionsManifest,
  adminPartnersManifest,
  adminEventsManifest,
  adminPublicationsManifest,
  adminDownloadsManifest,
  adminProjectActivitiesManifest,
  adminPagesManifest,
]

export const MANIFESTS_BY_ID: Readonly<Record<ModuleId, ModuleManifest>> = Object.fromEntries(
  ALL_MANIFESTS.map((m) => [m.id, m])
) as Record<ModuleId, ModuleManifest>
