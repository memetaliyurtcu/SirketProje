import { z } from "zod"

// ── Shared primitives ──────────────────────────────────────────────────────

const slug = z
  .string()
  .min(1)
  .max(128)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase alphanumeric with hyphens")

const isoDate = z
  .string()
  .datetime({ offset: true })
  .optional()

const status = z.enum(["draft", "published"])

const attachment = z.object({
  id: z.string(),
  title: z.string().min(1).max(256),
  fileType: z.string(),
  fileSize: z.number().nonnegative(),
  storagePath: z.string(),
  language: z.string().optional(),
})

// ── Event ──────────────────────────────────────────────────────────────────

export const EventWriteSchema = z.object({
  slug,
  title: z.string().min(1).max(256),
  description: z.string().max(2000).default(""),
  content: z.string().default(""),
  category: z.string().min(1).max(64),
  date: isoDate,
  endDate: isoDate,
  location: z.string().max(256).default(""),
  coverImage: z.string().url().optional().or(z.literal("")),
  gallery: z.array(z.string()).default([]),
  attachments: z.array(attachment).default([]),
  status,
  publishAt: isoDate,
  _commitMessage: z.string().optional(),
})

export type EventWrite = z.infer<typeof EventWriteSchema>

// ── Publication ────────────────────────────────────────────────────────────

export const PublicationWriteSchema = z.object({
  slug,
  title: z.string().min(1).max(256),
  abstract: z.string().max(4000).default(""),
  content: z.string().optional(),
  authors: z.array(z.string().max(128)).default([]),
  keywords: z.array(z.string().max(64)).default([]),
  tags: z.array(z.string().max(64)).default([]),
  type: z.string().min(1).max(64),
  journal: z.string().max(256).optional(),
  year: z.number().int().min(1900).max(2100),
  pdfPath: z.string().optional(),
  pdfUrl: z.string().url().optional().or(z.literal("")),
  citation: z.string().max(2000).optional(),
  doi: z.string().max(128).optional(),
  externalUrl: z.string().url().optional().or(z.literal("")),
  status,
  publishAt: isoDate,
  _commitMessage: z.string().optional(),
})

export type PublicationWrite = z.infer<typeof PublicationWriteSchema>

// ── Download ───────────────────────────────────────────────────────────────

export const DownloadWriteSchema = z.object({
  title: z.string().min(1).max(256),
  description: z.string().max(2000).optional(),
  category: z.string().min(1).max(64),
  language: z.string().min(2).max(10),
  fileType: z.string().min(1).max(16),
  fileSize: z.number().nonnegative(),
  storagePath: z.string().min(1),
  fileName: z.string().optional(),
  assetFamily: z.string().optional(),
  status,
  _commitMessage: z.string().optional(),
})

export type DownloadWrite = z.infer<typeof DownloadWriteSchema>

// ── Partner ────────────────────────────────────────────────────────────────

const partnerTag = z.enum(["coordinator", "partner", "ngo", "education", "company", "consulting"])

export const PartnerWriteSchema = z.object({
  name: z.string().min(1).max(256),
  description: z.string().max(2000).default(""),
  website: z.string().url().optional().or(z.literal("")),
  country: z.string().max(64).optional(),
  logoPath: z.string().optional(),
  logoPathLight: z.string().optional(),
  logoPathDark: z.string().optional(),
  tags: z.array(partnerTag).default([]),
  order: z.number().int().nonnegative().default(0),
  status,
  _commitMessage: z.string().optional(),
})

export type PartnerWrite = z.infer<typeof PartnerWriteSchema>

// ── Project Activity ───────────────────────────────────────────────────────

const activityCategory = z.enum([
  "tpm",
  "material-development",
  "testing-phase",
  "multiplier-event",
  "dissemination",
  "training-workshop",
  "seminar",
])

export const ProjectActivityWriteSchema = z.object({
  slug,
  title: z.string().min(1).max(256),
  description: z.string().max(4000).default(""),
  content: z.array(z.record(z.unknown())).default([]),
  category: activityCategory,
  date: isoDate,
  dateTBD: z.boolean().default(false),
  endDate: isoDate,
  location: z.string().max(256).optional(),
  coverImage: z.string().optional(),
  participants: z.number().int().nonnegative().optional(),
  gallery: z.array(z.string()).default([]),
  attachments: z.array(attachment).default([]),
  sortOrder: z.number().int().optional(),
  status,
  underDevelopment: z.boolean().default(false),
  _commitMessage: z.string().optional(),
})

export type ProjectActivityWrite = z.infer<typeof ProjectActivityWriteSchema>

// ── Contact Message ────────────────────────────────────────────────────────

export const ContactMessageSchema = z.object({
  name: z.string().min(1).max(128),
  lastName: z.string().max(128).optional(),
  email: z.string().email().max(256),
  phone: z.string().max(32).optional(),
  message: z.string().min(1).max(4000),
})

export type ContactMessage = z.infer<typeof ContactMessageSchema>

// ── Site Settings ──────────────────────────────────────────────────────────

const socialLink = z.object({
  platform: z.string().min(1).max(32),
  url: z.string().url(),
  icon: z.string().optional(),
})

const sponsorLogo = z.object({
  name: z.string().min(1).max(128),
  logoPath: z.string().min(1),
  url: z.string().url().optional(),
})

const footerLink = z.object({
  label: z.string().min(1).max(64),
  href: z.string().min(1).max(512),
})

export const SiteSettingsWriteSchema = z.object({
  address: z.string().max(512).default(""),
  email: z.string().email().max(256).default(""),
  phone: z.string().max(32).default(""),
  socialLinks: z.array(socialLink).default([]),
  sponsorLogos: z.array(sponsorLogo).default([]),
  footerLinks: z.array(footerLink).default([]),
  projectNumber: z.string().max(64).optional(),
  projectDuration: z.string().max(64).optional(),
})

export type SiteSettingsWrite = z.infer<typeof SiteSettingsWriteSchema>
