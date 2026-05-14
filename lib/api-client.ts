import axios, { AxiosError, AxiosInstance } from "axios"

// Types for API responses
export interface ApiResponse<T> {
  data?: T
  error?: string
  message?: string
}

export interface PaginatedResponse<T> {
  items: T[]
  total?: number
  hasMore?: boolean
}

// Entity Types
export interface Partner {
  id: string
  name: string | Record<string, string>
  description?: string | Record<string, string>
  logo?: string
  website?: string
  country?: string
  tags?: string[]
  order?: number
  status: "draft" | "published"
  createdAt?: string
  updatedAt?: string
}

export interface ProjectActivity {
  id: string
  title: string | Record<string, string>
  description?: string | Record<string, string>
  slug: string
  category?: string
  date?: string
  endDate?: string
  location?: string
  featuredImage?: string
  coverImage?: string
  images?: string[]
  sortOrder?: number
  underDevelopment?: boolean
  status: "draft" | "published"
  createdAt?: string
  updatedAt?: string
}

export interface Event {
  id: string
  title: string | Record<string, string>
  description?: string | Record<string, string>
  content?: string | Record<string, string>
  slug: string
  category?: string
  date?: string
  endDate?: string
  location?: string
  featuredImage?: string
  registrationUrl?: string
  status: "draft" | "published"
  createdAt?: string
  updatedAt?: string
}

export interface Publication {
  id: string
  title: string | Record<string, string>
  abstract?: string | Record<string, string>
  authors?: string[]
  type?: string
  journal?: string
  year?: number
  doi?: string
  url?: string
  pdfUrl?: string
  slug: string
  status: "draft" | "published"
  createdAt?: string
  updatedAt?: string
}

export interface Download {
  id: string
  title: string | Record<string, string>
  description?: string | Record<string, string>
  category?: string
  fileUrl: string
  fileName?: string
  fileSize?: number
  mimeType?: string
  downloadCount?: number
  status: "draft" | "published"
  createdAt?: string
  updatedAt?: string
}

export interface ContactMessage {
  id: string
  name: string
  email: string
  subject?: string
  message: string
  isRead: boolean
  createdAt?: string
}

export interface AnalyticsSummary {
  dailyStats: Array<{
    id: string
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
  }>
  auditLogs: Array<{
    id: string
    actorUid: string
    actorEmail: string
    actorRole?: string
    action: string
    targetType: string
    targetId: string
    timestamp: string | Date
    metadata?: Record<string, unknown>
  }>
  systemLogs: Array<{
    id: string
    level: string
    source: string
    message: string
    code?: string
    context?: Record<string, unknown>
    timestamp: string | Date
  }>
  trafficLogs: Array<{
    id: string
    type: string
    path?: string
    contentType?: string
    contentId?: string
    referrerDomain?: string
    country?: string
    sessionId?: string
    timestamp: string | Date
  }>
}

export interface SiteSettings {
  id: string
  [key: string]: unknown
}

export interface UserProfile {
  uid: string
  email: string
  displayName?: string
  role: "admin" | "editor" | "viewer"
  createdAt?: string
  updatedAt?: string
}

// API Error class
export class ApiError extends Error {
  status: number
  code?: string

  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.code = code
  }
}

/** Read the `__csrf` double-submit cookie (httpOnly: false, set on login). */
function readCsrfCookie(): string {
  if (typeof document === "undefined") return ""
  const match = document.cookie.match(/(?:^|;\s*)__csrf=([^;]*)/)
  return match ? decodeURIComponent(match[1]) : ""
}

// Create axios instance
const createApiClient = (): AxiosInstance => {
  const client = axios.create({
    baseURL: "/api/admin",
    timeout: 30000,
    headers: {
      "Content-Type": "application/json",
    },
    withCredentials: true, // Important: send cookies with requests
  })

  // Request interceptor — attach CSRF token for all state-mutation requests
  client.interceptors.request.use(
    (config) => {
      const method = (config.method ?? "get").toLowerCase()
      if (method !== "get" && method !== "head" && method !== "options") {
        const token = readCsrfCookie()
        if (token) {
          config.headers["x-csrf-token"] = token
        }
      }
      return config
    },
    (error) => Promise.reject(error)
  )

  // Response interceptor
  client.interceptors.response.use(
    (response) => response,
    (error: AxiosError<{ error?: string; message?: string }>) => {
      if (error.response) {
        const status = error.response.status
        const message = error.response.data?.error || error.response.data?.message || error.message

        if (status === 401) {
          // Redirect to login on unauthorized
          if (typeof window !== "undefined") {
            window.location.href = "/admin/login"
          }
        }

        throw new ApiError(message, status)
      }

      throw new ApiError(error.message || "Network error", 0)
    }
  )

  return client
}

export const client = createApiClient()

// Generic CRUD operations factory
function createCrudOperations<T extends { id: string }>(endpoint: string) {
  return {
    list: async (params?: Record<string, unknown>): Promise<T[]> => {
      const response = await client.get<{ items?: T[]; [key: string]: unknown }>(endpoint, {
        params,
      })
      // Handle different response formats
      if (Array.isArray(response.data)) {
        return response.data
      }
      return (
        response.data.items ||
        (Object.values(response.data).find((v) => Array.isArray(v)) as T[]) ||
        []
      )
    },

    get: async (id: string): Promise<T> => {
      const response = await client.get<T>(`${endpoint}/${id}`)
      return response.data
    },

    create: async (data: Omit<T, "id" | "createdAt" | "updatedAt">): Promise<T> => {
      const response = await client.post<T>(endpoint, data)
      return response.data
    },

    update: async (id: string, data: Partial<T>): Promise<T> => {
      const response = await client.put<T>(`${endpoint}/${id}`, data)
      return response.data
    },

    delete: async (id: string): Promise<void> => {
      await client.delete(`${endpoint}/${id}`)
    },
  }
}

// Admin API
export const adminApi = {
  // Partners
  partners: {
    ...createCrudOperations<Partner>("/partners"),
  },

  // Project Activities (note: API path is project-activities)
  activities: {
    ...createCrudOperations<ProjectActivity>("/project-activities"),
  },

  // Events
  events: {
    ...createCrudOperations<Event>("/events"),
  },

  // Publications
  publications: {
    ...createCrudOperations<Publication>("/publications"),
  },

  // Downloads
  downloads: {
    ...createCrudOperations<Download>("/downloads"),
  },

  // Messages
  messages: {
    list: async (): Promise<ContactMessage[]> => {
      const response = await client.get<{ messages: ContactMessage[] }>("/messages")
      return response.data.messages || []
    },
    markRead: async (id: string, isRead: boolean): Promise<void> => {
      await client.patch(`/messages/${id}`, { isRead })
    },
    delete: async (id: string): Promise<void> => {
      await client.delete(`/messages/${id}`)
    },
  },

  // Analytics
  analytics: {
    getSummary: async (days?: number): Promise<AnalyticsSummary> => {
      const response = await client.get<AnalyticsSummary>("/analytics-data", {
        params: { days },
      })
      return response.data
    },
  },

  // Settings
  settings: {
    get: async (): Promise<SiteSettings[]> => {
      const response = await client.get<{ settings: SiteSettings[] }>("/settings")
      return response.data.settings || []
    },
    update: async (id: string, data: Partial<SiteSettings>): Promise<SiteSettings> => {
      const response = await client.put<SiteSettings>(`/settings/${id}`, data)
      return response.data
    },
  },

  // Profile (uses /users endpoint with current user)
  profile: {
    get: async (): Promise<UserProfile> => {
      const response = await client.get<{ user: UserProfile }>("/profile")
      return response.data.user
    },
    update: async (data: Partial<UserProfile>): Promise<UserProfile> => {
      const response = await client.put<{ user: UserProfile }>("/profile", data)
      return response.data.user
    },
  },

  // Dashboard stats (already exists)
  stats: {
    get: async () => {
      const response = await client.get("/stats")
      return response.data
    },
  },

  // Recent items (already exists)
  recent: {
    get: async () => {
      const response = await client.get<{ items: unknown[] }>("/recent")
      return response.data.items || []
    },
  },
}

export default adminApi
