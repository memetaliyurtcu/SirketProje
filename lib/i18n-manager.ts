/**
 * i18n Translation Manager
 * 
 * Core library for managing translations with Firestore storage.
 * Locales configured dynamically in Firestore settings/i18n document.
 */

import { adminDb } from "@/lib/admin"
import { FieldValue } from "firebase-admin/firestore"
import { createRevision } from "@/lib/revision"
import { logAdminAction } from "@/lib/api-guard"
import type { SessionUser } from "@/lib/session"

// ============================================
// TYPES
// ============================================

export interface LocaleConfig {
  code: string
  name: string
  flag: string
  isDefault?: boolean
  enabled: boolean
  createdAt?: Date
}

export interface I18nConfig {
  locales: LocaleConfig[]
  sourceLocale: string
  namespaces: string[]
}

// Default config if none exists in Firestore
const DEFAULT_CONFIG: I18nConfig = {
  locales: [
    { code: "en", name: "English", flag: "🇬🇧", isDefault: true, enabled: true },
    { code: "de", name: "German (Deutsch)", flag: "🇩🇪", enabled: true },
    { code: "tr", name: "Turkish (Türkçe)", flag: "🇹🇷", enabled: true },
    { code: "it", name: "Italian (Italiano)", flag: "🇮🇹", enabled: true },
  ],
  sourceLocale: "en",
  namespaces: ["Common", "Nav", "Footer", "Home", "Admin"]
}

export interface TranslationDoc {
  messages: Record<string, unknown>
  updatedAt: Date
  updatedBy: { uid: string; email: string }
  approved: boolean
  approvedAt?: Date
  approvedBy?: { uid: string; email: string }
}

export type KeyStatus = "translated" | "empty" | "missing" | "extra" | "type_mismatch"

export interface TranslationKeyInfo {
  key: string
  namespace: string
  enValue: unknown
  targetValue: unknown
  status: KeyStatus
}

export interface LocaleStats {
  locale: string
  localeName: string
  flag: string
  totalKeys: number
  translatedCount: number
  emptyCount: number
  missingCount: number
  extraCount: number
  typeMismatchCount: number
  missingContentCount: number
  completionPercent: number
  completionPercentStrict: number
  approved: boolean
  updatedAt: Date | null
  updatedBy: string | null
}

export interface ComparisonResult {
  keys: TranslationKeyInfo[]
  stats: {
    total: number
    translated: number
    empty: number
    missing: number
    extra: number
    typeMismatch: number
  }
}

// ============================================
// CONSTANTS
// ============================================

const I18N_COLLECTION = "i18n"
const CONFIG_DOC = "settings/i18n"

// ============================================
// CONFIG MANAGEMENT
// ============================================

/**
 * Get i18n configuration from Firestore
 */
export async function getI18nConfig(): Promise<I18nConfig> {
  const doc = await adminDb.doc(CONFIG_DOC).get()
  
  if (!doc.exists) {
    await adminDb.doc(CONFIG_DOC).set(DEFAULT_CONFIG)
    return DEFAULT_CONFIG
  }
  
  const data = doc.data()!
  return {
    locales: data.locales || DEFAULT_CONFIG.locales,
    sourceLocale: data.sourceLocale || "en",
    namespaces: data.namespaces || DEFAULT_CONFIG.namespaces
  }
}

/**
 * Get all enabled locales
 */
export async function getEnabledLocales(): Promise<LocaleConfig[]> {
  const config = await getI18nConfig()
  return config.locales.filter(l => l.enabled)
}

/**
 * Get target locales (all except source)
 */
export async function getTargetLocales(): Promise<LocaleConfig[]> {
  const config = await getI18nConfig()
  return config.locales.filter(l => l.enabled && l.code !== config.sourceLocale)
}

/**
 * Add a new locale
 */
export async function addLocale(
  locale: Omit<LocaleConfig, 'createdAt'>,
  actor: SessionUser
): Promise<void> {
  const config = await getI18nConfig()
  
  if (config.locales.some(l => l.code === locale.code)) {
    throw new Error(`Locale ${locale.code} already exists`)
  }
  
  if (!/^[a-z]{2,5}$/.test(locale.code)) {
    throw new Error("Locale code must be 2-5 lowercase letters")
  }
  
  const newLocale: LocaleConfig = {
    ...locale,
    createdAt: new Date()
  }
  
  config.locales.push(newLocale)
  
  await adminDb.doc(CONFIG_DOC).set({ locales: config.locales }, { merge: true })
  
  await adminDb.collection(I18N_COLLECTION).doc(locale.code).set({
    messages: {},
    updatedAt: FieldValue.serverTimestamp(),
    updatedBy: { uid: actor.uid, email: actor.email },
    approved: false
  })
  
  await logAdminAction(actor, "create", "i18nLocale", locale.code, {
    name: locale.name, flag: locale.flag
  })
}

/**
 * Remove a locale (admin only)
 */
export async function removeLocale(
  localeCode: string,
  actor: SessionUser
): Promise<void> {
  const config = await getI18nConfig()
  
  if (localeCode === config.sourceLocale) {
    throw new Error("Cannot remove the source locale")
  }
  
  const localeIndex = config.locales.findIndex(l => l.code === localeCode)
  if (localeIndex === -1) {
    throw new Error(`Locale ${localeCode} not found`)
  }
  
  config.locales.splice(localeIndex, 1)
  await adminDb.doc(CONFIG_DOC).set({ locales: config.locales }, { merge: true })
  
  await adminDb.collection(I18N_COLLECTION).doc(localeCode).delete()
  
  await logAdminAction(actor, "delete", "i18nLocale", localeCode, {})
}

/**
 * Update locale config (name, flag, enabled)
 */
export async function updateLocaleConfig(
  localeCode: string,
  updates: Partial<Pick<LocaleConfig, 'name' | 'flag' | 'enabled'>>,
  actor: SessionUser
): Promise<void> {
  const config = await getI18nConfig()
  
  const locale = config.locales.find(l => l.code === localeCode)
  if (!locale) {
    throw new Error(`Locale ${localeCode} not found`)
  }
  
  Object.assign(locale, updates)
  
  await adminDb.doc(CONFIG_DOC).set({ locales: config.locales }, { merge: true })
  
  await logAdminAction(actor, "update", "i18nLocale", localeCode, updates)
}

/**
 * Add a namespace to config
 */
export async function addNamespaceToConfig(
  namespace: string,
  actor: SessionUser
): Promise<void> {
  const config = await getI18nConfig()
  
  if (config.namespaces.includes(namespace)) {
    throw new Error(`Namespace ${namespace} already exists`)
  }
  
  config.namespaces.push(namespace)
  config.namespaces.sort()
  
  await adminDb.doc(CONFIG_DOC).set({ namespaces: config.namespaces }, { merge: true })
  
  await logAdminAction(actor, "create", "i18nNamespace", namespace, {})
}

// ============================================
// KEY UTILITIES
// ============================================

/**
 * Flatten nested object to dot-notation keys
 */
export function flattenKeys(
  obj: Record<string, unknown>,
  prefix = ""
): Record<string, unknown> {
  const result: Record<string, unknown> = {}
  
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key
    
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      Object.assign(result, flattenKeys(value as Record<string, unknown>, fullKey))
    } else {
      result[fullKey] = value
    }
  }
  
  return result
}

/**
 * Unflatten dot-notation keys back to nested object
 */
export function unflattenKeys(obj: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {}
  
  for (const [key, value] of Object.entries(obj)) {
    const parts = key.split(".")
    let current = result
    
    for (let i = 0; i < parts.length - 1; i++) {
      if (!current[parts[i]]) {
        current[parts[i]] = {}
      }
      current = current[parts[i]] as Record<string, unknown>
    }
    
    current[parts[parts.length - 1]] = value
  }
  
  return result
}

/**
 * Extract namespace from key (first part before dot)
 */
export function getNamespace(key: string): string {
  return key.split(".")[0]
}

/**
 * Get all unique namespaces from keys array
 */
export function extractNamespaces(keys: string[]): string[] {
  const namespaces = new Set(keys.map(getNamespace))
  return Array.from(namespaces).sort()
}

// ============================================
// FIRESTORE OPERATIONS  
// ============================================

/**
 * Get translation document for a locale
 */
export async function getTranslationDoc(locale: string): Promise<TranslationDoc | null> {
  const doc = await adminDb.collection(I18N_COLLECTION).doc(locale).get()
  
  if (!doc.exists) {
    return null
  }
  
  const data = doc.data()!
  return {
    messages: data.messages || {},
    updatedAt: data.updatedAt?.toDate() || new Date(),
    updatedBy: data.updatedBy || { uid: "", email: "" },
    approved: data.approved || false,
    approvedAt: data.approvedAt?.toDate(),
    approvedBy: data.approvedBy,
  }
}

/**
 * Get all translation documents for enabled locales
 */
export async function getAllTranslationDocs(): Promise<Map<string, TranslationDoc>> {
  const locales = await getEnabledLocales()
  const result = new Map<string, TranslationDoc>()
  
  for (const locale of locales) {
    const doc = await getTranslationDoc(locale.code)
    if (doc) {
      result.set(locale.code, doc)
    }
  }
  
  return result
}

/**
 * Save translation document with audit
 */
export async function saveTranslationDoc(
  locale: string,
  messages: Record<string, unknown>,
  actor: SessionUser,
  commitMessage?: string
): Promise<void> {
  const docRef = adminDb.collection(I18N_COLLECTION).doc(locale)
  
  const beforeDoc = await docRef.get()
  const beforeState = beforeDoc.exists 
    ? { id: locale, ...beforeDoc.data() } as Record<string, unknown>
    : null
  
  await docRef.set({
    messages,
    updatedAt: FieldValue.serverTimestamp(),
    updatedBy: { uid: actor.uid, email: actor.email },
    approved: false,
  }, { merge: true })
  
  const afterDoc = await docRef.get()
  const afterState = { id: locale, ...afterDoc.data() } as Record<string, unknown>
  
  await createRevision({
    targetType: "i18nLocale",
    targetId: locale,
    action: beforeState ? "update" : "create",
    before: beforeState,
    after: afterState,
    actor,
    message: commitMessage || `Updated ${locale} translations`,
    meta: { source: "admin-ui" }
  })
  
  await logAdminAction(actor, beforeState ? "update" : "create", "i18nLocale", locale, {
    keyCount: Object.keys(flattenKeys(messages)).length
  })
}

/**
 * Approve a locale (admin only)
 */
export async function approveLocale(
  locale: string,
  actor: SessionUser
): Promise<void> {
  const docRef = adminDb.collection(I18N_COLLECTION).doc(locale)
  
  await docRef.update({
    approved: true,
    approvedAt: FieldValue.serverTimestamp(),
    approvedBy: { uid: actor.uid, email: actor.email },
  })
  
  await logAdminAction(actor, "approve", "i18nLocale", locale, {})
}

// ============================================
// COMPARISON & SYNC
// ============================================

/**
 * Compare source (EN) with target locale
 */
export function compareLocales(
  sourceMessages: Record<string, unknown>,
  targetMessages: Record<string, unknown>
): ComparisonResult {
  const sourceFlat = flattenKeys(sourceMessages)
  const targetFlat = flattenKeys(targetMessages)
  
  const sourceKeys = new Set(Object.keys(sourceFlat))
  const targetKeys = new Set(Object.keys(targetFlat))
  
  const keys: TranslationKeyInfo[] = []
  let translated = 0
  let empty = 0
  let missing = 0
  let extra = 0
  let typeMismatch = 0
  
  for (const key of sourceKeys) {
    const enValue = sourceFlat[key]
    const targetValue = targetFlat[key]
    const namespace = getNamespace(key)
    
    if (!targetKeys.has(key)) {
      keys.push({ key, namespace, enValue, targetValue: null, status: "missing" })
      missing++
    } else if (typeof enValue !== typeof targetValue && targetValue !== null) {
      keys.push({ key, namespace, enValue, targetValue, status: "type_mismatch" })
      typeMismatch++
    } else if (targetValue === "" || targetValue === null) {
      keys.push({ key, namespace, enValue, targetValue, status: "empty" })
      empty++
    } else {
      keys.push({ key, namespace, enValue, targetValue, status: "translated" })
      translated++
    }
  }
  
  for (const key of targetKeys) {
    if (!sourceKeys.has(key)) {
      const targetValue = targetFlat[key]
      const namespace = getNamespace(key)
      keys.push({ key, namespace, enValue: null, targetValue, status: "extra" })
      extra++
    }
  }
  
  keys.sort((a, b) => {
    if (a.namespace !== b.namespace) return a.namespace.localeCompare(b.namespace)
    return a.key.localeCompare(b.key)
  })
  
  return {
    keys,
    stats: { total: sourceKeys.size, translated, empty, missing, extra, typeMismatch }
  }
}

/**
 * Sync missing keys from source locale to target locale
 */
export async function syncMissingKeys(
  targetLocale: string,
  actor: SessionUser,
  options: { usePlaceholder?: boolean; removeExtra?: boolean } = {}
): Promise<{ added: number; removed: number }> {
  const config = await getI18nConfig()
  const enDoc = await getTranslationDoc(config.sourceLocale)
  const targetDoc = await getTranslationDoc(targetLocale)
  
  if (!enDoc) {
    throw new Error("Source translations not found in Firestore")
  }
  
  const sourceFlat = flattenKeys(enDoc.messages)
  const targetFlat = targetDoc ? flattenKeys(targetDoc.messages) : {}
  
  const sourceKeys = new Set(Object.keys(sourceFlat))
  const targetKeys = new Set(Object.keys(targetFlat))
  
  let added = 0
  let removed = 0
  
  for (const key of sourceKeys) {
    if (!targetKeys.has(key)) {
      const enValue = sourceFlat[key]
      targetFlat[key] = options.usePlaceholder && typeof enValue === "string"
        ? `[TODO] ${enValue}`
        : ""
      added++
    }
  }
  
  if (options.removeExtra) {
    for (const key of targetKeys) {
      if (!sourceKeys.has(key)) {
        delete targetFlat[key]
        removed++
      }
    }
  }
  
  const newMessages = unflattenKeys(targetFlat)
  await saveTranslationDoc(
    targetLocale, 
    newMessages, 
    actor,
    `Synced ${added} missing keys${removed > 0 ? `, removed ${removed} extra keys` : ""}`
  )
  
  return { added, removed }
}

/**
 * Helper function to detect if a value contains [MISSING] placeholder
 */
function isMissingTranslation(value: unknown): boolean {
  return typeof value === "string" && value.includes("[MISSING]")
}

/**
 * Get stats for all locales
 */
export async function getTranslationStats(): Promise<LocaleStats[]> {
  const config = await getI18nConfig()
  const docs = await getAllTranslationDocs()
  const enDoc = docs.get(config.sourceLocale)
  
  if (!enDoc) {
    return []
  }
  
  const enFlat = flattenKeys(enDoc.messages)
  const totalKeys = Object.keys(enFlat).length
  const stats: LocaleStats[] = []
  const enabledLocales = config.locales.filter(l => l.enabled)
  
  for (const localeConfig of enabledLocales) {
    const doc = docs.get(localeConfig.code)
    
    if (localeConfig.code === config.sourceLocale) {
      stats.push({
        locale: localeConfig.code,
        localeName: localeConfig.name,
        flag: localeConfig.flag,
        totalKeys,
        translatedCount: totalKeys,
        emptyCount: 0,
        missingCount: 0,
        extraCount: 0,
        typeMismatchCount: 0,
        missingContentCount: 0,
        completionPercent: 100,
        completionPercentStrict: 100,
        approved: true,
        updatedAt: doc?.updatedAt || null,
        updatedBy: doc?.updatedBy?.email || null,
      })
      continue
    }
    
    if (!doc) {
      stats.push({
        locale: localeConfig.code,
        localeName: localeConfig.name,
        flag: localeConfig.flag,
        totalKeys,
        translatedCount: 0,
        emptyCount: 0,
        missingCount: totalKeys,
        extraCount: 0,
        typeMismatchCount: 0,
        missingContentCount: 0,
        completionPercent: 0,
        completionPercentStrict: 0,
        approved: false,
        updatedAt: null,
        updatedBy: null,
      })
      continue
    }
    
    const comparison = compareLocales(enDoc.messages, doc.messages)
    
    // Count entries with [MISSING] placeholder
    const missingContentCount = comparison.keys.filter(k => 
      k.status === "translated" && isMissingTranslation(k.targetValue)
    ).length
    
    // Calculate strict completion (excluding [MISSING] entries)
    const actualTranslatedCount = comparison.stats.translated - missingContentCount
    const completionPercentStrict = totalKeys > 0 
      ? Math.round((actualTranslatedCount / totalKeys) * 100) 
      : 0
    
    stats.push({
      locale: localeConfig.code,
      localeName: localeConfig.name,
      flag: localeConfig.flag,
      totalKeys,
      translatedCount: comparison.stats.translated,
      emptyCount: comparison.stats.empty,
      missingCount: comparison.stats.missing,
      extraCount: comparison.stats.extra,
      typeMismatchCount: comparison.stats.typeMismatch,
      missingContentCount,
      completionPercent: totalKeys > 0 
        ? Math.round((comparison.stats.translated / totalKeys) * 100) 
        : 0,
      completionPercentStrict,
      approved: doc.approved,
      updatedAt: doc.updatedAt,
      updatedBy: doc.updatedBy?.email || null,
    })
  }
  
  return stats
}

/**
 * Import translations from JSON file content
 */
export async function importTranslations(
  locale: string,
  messages: Record<string, unknown>,
  actor: SessionUser
): Promise<void> {
  await saveTranslationDoc(locale, messages, actor, `Imported ${locale} translations from file`)
}
