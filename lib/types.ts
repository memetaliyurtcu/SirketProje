export type BlockType =
  | "hero"
  | "richText"
  | "image"
  | "gallery"
  | "stats"
  | "partnersGrid"
  | "ctaRow"
  | "eventsGrid"
  | "downloadsGrid"
  | "publicationsGrid"
  | "timeline"
  | "cardsGrid"
  | "metricsGrid"
  | "projectActivityGrid"

export interface ContentBlock {
  id: string
  type: BlockType
  data: Record<string, unknown>
  order: number
}



// Events
export interface Event {
  id: string
  slug: string
  title: string
  description: string
  content: string
  category: string
  date?: Date
  endDate?: Date
  location: string
  coverImage?: string
  gallery: string[]
  attachments: Attachment[]
  status: "draft" | "published"
  publishAt?: Date
  updatedAt: Date
  createdAt: Date
}

// Publications
export interface Publication {
  id: string
  slug: string
  title: string
  abstract: string
  content?: string
  authors?: string[]
  keywords?: string[]
  tags?: string[]
  type: string // Journal Article, Conference Paper, Technical Report, etc.
  journal?: string
  year: number
  pdfPath?: string
  pdfUrl?: string
  citation?: string
  doi?: string
  externalUrl?: string
  status: "draft" | "published"
  publishAt?: Date
  updatedAt?: Date
  createdAt?: Date
}

// Deliverables
export interface Deliverable {
  id: string
  title: string
  description: string
  slug: string
  status: "draft" | "published"
  type: string // e.g., "report", "software", "dataset"
  date: Date
  createdAt: Date
  updatedAt: Date
}

// Downloads
export type DownloadCategory = "game-board" | "game-cards" | "game-instructions" | "balance-sheet" | "training-module" | "practical-guide" | "newsletter"

export interface Download {
  id: string
  title: string
  description?: string
  category: DownloadCategory | string
  language: string
  fileType: string
  fileSize: number
  storagePath: string
  filePath?: string
  fileName?: string
  downloadCount: number
  assetFamily?: string // Groups multi-language variants
  status: "draft" | "published"
  updatedAt: Date
  createdAt: Date
}

// Attachments
export interface Attachment {
  id: string
  title: string
  fileType: string
  fileSize: number
  storagePath: string
  language?: string
}

// Contact Messages
export interface ContactMessage {
  id: string
  name: string
  lastName?: string
  email: string
  phone?: string
  message: string
  read: boolean
  createdAt: Date
}

// Admin Users
export type UserRole = "admin" | "editor"

export interface AdminUser {
  uid: string
  email: string
  displayName?: string
  role: UserRole
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

// API Response types
export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
}

// Analytics
export type AnalyticsEventType = "page_view" | "content_view" | "download_click" | "contact_submit"

export interface AnalyticsEvent {
  id?: string
  type: AnalyticsEventType
  path?: string // for page view
  contentType?: string // page, activity, publication, etc
  contentId?: string
  referrerDomain?: string
  country?: string
  sessionId?: string
  ipHash?: string
  uaFamily?: string // Chrome, Safari, etc
  
  // Download specific
  downloadId?: string
  category?: string
  language?: string
  result?: "success" | "blocked"

  timestamp: Date // Firestore Timestamp
}

export interface DailyAnalyticsStats {
  id: string // YYYY-MM-DD
  date: string
  pageViewsTotal: number
  pageViewsByPath: Record<string, number>
  viewsByCountry: Record<string, number>
  viewsByReferrer: Record<string, number>
  
  contentViewsById: Record<string, number>
  
  downloadsById: Record<string, number>
  downloadsTotal: number
  downloadsByCategory: Record<string, number>
  downloadsByLanguage: Record<string, number>
  
  contactSubmissionsTotal: number
  errorsTotal: number
  blockedTotal: number
}

// System Logs
export type SystemLogLevel = "info" | "warn" | "error" | "security"

export interface SystemLog {
  id: string
  level: SystemLogLevel
  source: string // api/auth, api/download, etc
  message: string
  code?: string
  context?: Record<string, unknown> // path, uid, endpoint
  timestamp: Date
}

// Updated AuditLog to include actorRole
export interface AuditLog {
  id: string
  actorUid: string
  actorEmail: string
  actorRole?: string // admin | editor
  action: string
  targetType: string
  targetId: string
  timestamp: Date
  metadata?: Record<string, unknown>
}

// Partners
export type PartnerTag = "coordinator" | "partner" | "ngo" | "education" | "company" | "consulting"

export interface Partner {
  id: string
  name: string
  description: string
  website?: string
  country?: string
  logoPath?: string                // Legacy field for backward compatibility
  logoPathLight?: string           // Logo for light mode
  logoPathDark?: string            // Logo for dark mode
  tags: PartnerTag[]
  order: number
  status: "draft" | "published"
  createdAt: Date
  updatedAt: Date
}

// Project Activity
export type ProjectActivityCategory =
  | "tpm"
  | "material-development"
  | "testing-phase"
  | "multiplier-event"
  | "dissemination"
  | "training-workshop"
  | "seminar"

export interface ProjectActivity {
  id: string
  slug: string
  title: string
  description: string
  content: ContentBlock[]
  category: ProjectActivityCategory
  date?: Date
  dateTBD?: boolean
  endDate?: Date
  location?: string
  coverImage?: string
  participants?: number
  gallery: string[]
  attachments: Attachment[]
  sortOrder?: number
  status: "draft" | "published"
  underDevelopment: boolean
  createdAt: Date
  updatedAt: Date
}

// Site Settings
export interface SocialLink {
  platform: string
  url: string
  icon?: string
}

export interface SponsorLogo {
  name: string
  logoPath: string
  url?: string
}

export interface FooterLink {
  label: string
  href: string
}

export interface SiteSettings {
  address: string
  email: string
  phone: string
  socialLinks: SocialLink[]
  sponsorLogos: SponsorLogo[]
  footerLinks: FooterLink[]
  projectNumber?: string
  projectDuration?: string
}

export interface SearchResult {
  id: string
  type: "project-activity" | "publication" | "download" | "partner" | "event" | "page"
  title: string
  description?: string
  url: string
  score?: number
  matchedField?: string
}

// ============================================
// REVISION SYSTEM TYPES (Git-like Change History)
// ============================================

export type RevisionTargetType = 
  | "projectActivity"  
  | "download" 
  | "publication" 
  | "partner" 
  | "siteSetting"
  | "event"
  | "i18nLocale"
  | "sitePage"


export type RevisionAction = 
  | "create" 
  | "update" 
  | "delete" 
  | "publish" 
  | "unpublish" 
  | "archive" 
  | "upload" 
  | "restore" 
  | "revert"

// Diff Types
export interface FieldDiff {
  path: string
  type: "added" | "removed" | "changed"
  from?: unknown
  to?: unknown
}

export interface ArrayDiffOp {
  type: "add" | "remove" | "update" | "move"
  key?: string
  index?: number
  fromIndex?: number
  toIndex?: number
  fromValue?: unknown
  toValue?: unknown
}

export interface ArrayDiff {
  path: string
  ops: ArrayDiffOp[]
}

export interface BlockDiff {
  blockId: string
  type: "added" | "removed" | "moved" | "updated"
  blockType?: string
  fromIndex?: number
  toIndex?: number
  fieldDiffs?: FieldDiff[]
}

export interface StructuredDiff {
  fieldDiffs: FieldDiff[]
  arrayDiffs: ArrayDiff[]
  blockDiffs: BlockDiff[]
}

// Main Revision Type
export interface Revision {
  id: string
  targetType: RevisionTargetType
  targetId: string
  action: RevisionAction
  actorUid: string
  actorEmail: string
  actorRole: "admin" | "editor"
  timestamp: Date
  message: string
  before: Record<string, unknown> | null
  after: Record<string, unknown> | null
  diff: StructuredDiff
  changeSummary: string[]
  meta: {
    source: "admin-ui" | "api" | "system"
    ipHash?: string
    userAgentFamily?: string
    requestId?: string
  }
  revertOfRevisionId?: string
  schemaVersion: number
}

// Quick-lookup pointer for latest revision per document
export interface RevisionPointer {
  targetType: RevisionTargetType
  targetId: string
  latestRevisionId: string
  revisionCount: number
  updatedAt: Date
}

// Content lock for conflict prevention
export interface ContentLock {
  targetType: RevisionTargetType
  targetId: string
  lockedByUid: string
  lockedByEmail: string
  lockedAt: Date
  expiresAt: Date
}
