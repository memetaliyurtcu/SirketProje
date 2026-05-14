"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/components/auth-provider"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Globe,
  Bell,
  Save,
  Loader2,
  Building,
  Mail,
  Phone,
  Search,
  Palette,
  Calendar,
  MapPin,
  ExternalLink,
  AlertTriangle,
  Clock,
  Shield,
  Database,
  Instagram,
  Youtube,
  Github,
} from "lucide-react"
import { client } from "@/lib/api-client"
import { toast } from "sonner"
import { format } from "date-fns"

interface SiteSettings {
  // Branding
  siteName: string
  siteDescription: string
  siteTagline: string
  logoUrl: string
  faviconUrl: string
  primaryColor: string

  // Contact
  contactEmail: string
  contactPhone: string
  address: string
  officeHours: string
  mapCoordinates: {
    lat: number
    lng: number
  }

  // Social Links
  socialLinks: {
    twitter?: string
    linkedin?: string
    facebook?: string
    instagram?: string
    youtube?: string
    github?: string
  }

  // SEO
  seo: {
    metaTitle: string
    metaDescription: string
    metaKeywords: string
    ogImage: string
    googleAnalyticsId: string
  }

  // Project Info
  project: {
    projectNumber: string
    fundingProgram: string
    startDate: string
    endDate: string
    coordinator: string
    fundingAmount: string
  }

  // Features
  features: {
    enableComments: boolean
    enableNewsletter: boolean
    enableAnalytics: boolean
    enableContactForm: boolean
    maintenanceMode: boolean
    maintenanceMessage?: string
  }

  // Metadata
  updatedAt?: Date
  updatedBy?: string
}

const defaultSettings: SiteSettings = {
  siteName: "Project Name",
  siteDescription: "Short site description",
  siteTagline: "Financial literacy for everyone",
  logoUrl: "",
  faviconUrl: "",
  primaryColor: "#2563eb",
  contactEmail: "",
  contactPhone: "",
  address: "",
  officeHours: "",
  mapCoordinates: { lat: 52.4995, lng: 13.3815 },
  socialLinks: {},
  seo: {
    metaTitle: "",
    metaDescription: "",
    metaKeywords: "",
    ogImage: "",
    googleAnalyticsId: "",
  },
  project: {
    projectNumber: "",
    fundingProgram: "Erasmus+",
    startDate: "",
    endDate: "",
    coordinator: "",
    fundingAmount: "",
  },
  features: {
    enableComments: false,
    enableNewsletter: false,
    enableAnalytics: true,
    enableContactForm: true,
    maintenanceMode: false,
    maintenanceMessage: "",
  },
}

export default function AdminSettingsPage() {
  const { isAdmin } = useAuth()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [hasChanges, setHasChanges] = useState(false)
  const [settings, setSettings] = useState<SiteSettings>(defaultSettings)
  const [lastSaved, setLastSaved] = useState<Date | null>(null)

  useEffect(() => {
    async function fetchSettings() {
      try {
        const response = await client.get("/settings")
        if (response.data.settings) {
          const data = response.data.settings
          setSettings({
            ...defaultSettings,
            ...data,
            seo: { ...defaultSettings.seo, ...(data.seo || {}) },
            project: { ...defaultSettings.project, ...(data.project || {}) },
            socialLinks: { ...defaultSettings.socialLinks, ...(data.socialLinks || {}) },
            features: { ...defaultSettings.features, ...(data.features || {}) },
            mapCoordinates: { ...defaultSettings.mapCoordinates, ...(data.mapCoordinates || {}) },
          } as SiteSettings)
          if (data.updatedAt) {
            setLastSaved(new Date(data.updatedAt))
          }
        }
      } catch (error) {
        console.error("Error fetching settings:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchSettings()
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      await client.put("/settings", settings)
      setLastSaved(new Date())
      setHasChanges(false)
      toast.success("Settings saved successfully!")
    } catch (error) {
      console.error("Error saving settings:", error)
      toast.error("Failed to save settings")
    } finally {
      setSaving(false)
    }
  }

  const updateSettings = (updates: Partial<SiteSettings>) => {
    setSettings((prev) => ({ ...prev, ...updates }))
    setHasChanges(true)
  }

  const updateNested = <K extends keyof SiteSettings>(
    key: K,
    field: string,
    value: string | number | boolean
  ) => {
    setSettings((prev) => ({
      ...prev,
      [key]: { ...(prev[key] as object), [field]: value },
    }))
    setHasChanges(true)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Site Settings</h1>
          <p className="text-muted-foreground">Manage site configuration, branding, and features</p>
        </div>
        <div className="flex items-center gap-3">
          {lastSaved && (
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Last saved: {format(lastSaved, "MMM d, HH:mm")}
            </span>
          )}
          {hasChanges && (
            <Badge variant="outline" className="text-amber-600 border-amber-600">
              Unsaved changes
            </Badge>
          )}
          <Button onClick={handleSave} disabled={saving || !hasChanges}>
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Save All Changes
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Maintenance Mode Warning */}
      {settings.features.maintenanceMode && (
        <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-4 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-destructive" />
          <div>
            <p className="font-medium text-destructive">Maintenance Mode Active</p>
            <p className="text-sm text-muted-foreground">
              The site is currently in maintenance mode. Only administrators can access it.
            </p>
          </div>
        </div>
      )}

      <Tabs defaultValue="branding" className="space-y-6">
        <TabsList className="grid grid-cols-6 w-full">
          <TabsTrigger value="branding" className="text-xs">
            <Palette className="w-4 h-4 mr-1" />
            Branding
          </TabsTrigger>
          <TabsTrigger value="contact" className="text-xs">
            <Building className="w-4 h-4 mr-1" />
            Contact
          </TabsTrigger>
          <TabsTrigger value="social" className="text-xs">
            <Globe className="w-4 h-4 mr-1" />
            Social
          </TabsTrigger>
          <TabsTrigger value="seo" className="text-xs">
            <Search className="w-4 h-4 mr-1" />
            SEO
          </TabsTrigger>
          <TabsTrigger value="project" className="text-xs">
            <Database className="w-4 h-4 mr-1" />
            Project
          </TabsTrigger>
          <TabsTrigger value="features" className="text-xs">
            <Shield className="w-4 h-4 mr-1" />
            Features
          </TabsTrigger>
        </TabsList>

        {/* Branding Tab */}
        <TabsContent value="branding">
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Palette className="w-5 h-5" />
                  Site Branding
                </CardTitle>
                <CardDescription>
                  Configure your site&apos;s name, description, and visual identity
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="siteName">Site Name *</Label>
                    <Input
                      id="siteName"
                      value={settings.siteName}
                      onChange={(e) => updateSettings({ siteName: e.target.value })}
                      placeholder="Enter site name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="siteTagline">Tagline</Label>
                    <Input
                      id="siteTagline"
                      value={settings.siteTagline}
                      onChange={(e) => updateSettings({ siteTagline: e.target.value })}
                      placeholder="Short catchy phrase"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="siteDescription">Site Description</Label>
                  <Textarea
                    id="siteDescription"
                    value={settings.siteDescription}
                    onChange={(e) => updateSettings({ siteDescription: e.target.value })}
                    placeholder="Describe your site in a few sentences"
                    rows={3}
                  />
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="primaryColor">Primary Color</Label>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={settings.primaryColor}
                        onChange={(e) => updateSettings({ primaryColor: e.target.value })}
                        className="w-10 h-10 rounded border cursor-pointer"
                      />
                      <Input
                        id="primaryColor"
                        value={settings.primaryColor}
                        onChange={(e) => updateSettings({ primaryColor: e.target.value })}
                        placeholder="#16a34a"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="logoUrl">Logo URL</Label>
                    <Input
                      id="logoUrl"
                      value={settings.logoUrl}
                      onChange={(e) => updateSettings({ logoUrl: e.target.value })}
                      placeholder="https://..."
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="faviconUrl">Favicon URL</Label>
                    <Input
                      id="faviconUrl"
                      value={settings.faviconUrl}
                      onChange={(e) => updateSettings({ faviconUrl: e.target.value })}
                      placeholder="https://..."
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Contact Tab */}
        <TabsContent value="contact">
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building className="w-5 h-5" />
                  Contact Information
                </CardTitle>
                <CardDescription>
                  Organization contact details displayed on the site
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="contactEmail">
                      <Mail className="w-4 h-4 inline mr-2" />
                      Contact Email
                    </Label>
                    <Input
                      id="contactEmail"
                      type="email"
                      value={settings.contactEmail}
                      onChange={(e) => updateSettings({ contactEmail: e.target.value })}
                      placeholder="contact@example.com"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="contactPhone">
                      <Phone className="w-4 h-4 inline mr-2" />
                      Contact Phone
                    </Label>
                    <Input
                      id="contactPhone"
                      value={settings.contactPhone}
                      onChange={(e) => updateSettings({ contactPhone: e.target.value })}
                      placeholder="+49 30 123 4567"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="address">
                      <MapPin className="w-4 h-4 inline mr-2" />
                      Address
                    </Label>
                    <Textarea
                      id="address"
                      value={settings.address}
                      onChange={(e) => updateSettings({ address: e.target.value })}
                      placeholder="Street Address&#10;City, ZIP&#10;Country"
                      rows={3}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="officeHours">
                      <Clock className="w-4 h-4 inline mr-2" />
                      Office Hours
                    </Label>
                    <Textarea
                      id="officeHours"
                      value={settings.officeHours}
                      onChange={(e) => updateSettings({ officeHours: e.target.value })}
                      placeholder="Monday - Friday&#10;9:00 AM - 5:00 PM CET"
                      rows={3}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Map Location</Label>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Input
                        type="number"
                        step="0.0001"
                        value={settings.mapCoordinates.lat}
                        onChange={(e) =>
                          updateNested("mapCoordinates", "lat", parseFloat(e.target.value) || 0)
                        }
                        placeholder="Latitude"
                      />
                      <p className="text-xs text-muted-foreground mt-1">Latitude (e.g., 52.4995)</p>
                    </div>
                    <div>
                      <Input
                        type="number"
                        step="0.0001"
                        value={settings.mapCoordinates.lng}
                        onChange={(e) =>
                          updateNested("mapCoordinates", "lng", parseFloat(e.target.value) || 0)
                        }
                        placeholder="Longitude"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Longitude (e.g., 13.3815)
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Social Tab */}
        <TabsContent value="social">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="w-5 h-5" />
                Social Media Links
              </CardTitle>
              <CardDescription>Connect your social media profiles</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <ExternalLink className="w-4 h-4" /> Twitter / X
                  </Label>
                  <Input
                    value={settings.socialLinks.twitter || ""}
                    onChange={(e) => updateNested("socialLinks", "twitter", e.target.value)}
                    placeholder="https://twitter.com/yourhandle"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <ExternalLink className="w-4 h-4" /> LinkedIn
                  </Label>
                  <Input
                    value={settings.socialLinks.linkedin || ""}
                    onChange={(e) => updateNested("socialLinks", "linkedin", e.target.value)}
                    placeholder="https://linkedin.com/company/..."
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <ExternalLink className="w-4 h-4" /> Facebook
                  </Label>
                  <Input
                    value={settings.socialLinks.facebook || ""}
                    onChange={(e) => updateNested("socialLinks", "facebook", e.target.value)}
                    placeholder="https://facebook.com/..."
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Instagram className="w-4 h-4" /> Instagram
                  </Label>
                  <Input
                    value={settings.socialLinks.instagram || ""}
                    onChange={(e) => updateNested("socialLinks", "instagram", e.target.value)}
                    placeholder="https://instagram.com/..."
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Youtube className="w-4 h-4" /> YouTube
                  </Label>
                  <Input
                    value={settings.socialLinks.youtube || ""}
                    onChange={(e) => updateNested("socialLinks", "youtube", e.target.value)}
                    placeholder="https://youtube.com/..."
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Github className="w-4 h-4" /> GitHub
                  </Label>
                  <Input
                    value={settings.socialLinks.github || ""}
                    onChange={(e) => updateNested("socialLinks", "github", e.target.value)}
                    placeholder="https://github.com/..."
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* SEO Tab */}
        <TabsContent value="seo">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="w-5 h-5" />
                SEO Settings
              </CardTitle>
              <CardDescription>Optimize your site for search engines</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="metaTitle">Meta Title</Label>
                <Input
                  id="metaTitle"
                  value={settings.seo.metaTitle}
                  onChange={(e) => updateNested("seo", "metaTitle", e.target.value)}
                  placeholder="Project Name — short tagline"
                />
                <p className="text-xs text-muted-foreground">
                  Recommended: 50-60 characters. Current: {settings.seo.metaTitle.length}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="metaDescription">Meta Description</Label>
                <Textarea
                  id="metaDescription"
                  value={settings.seo.metaDescription}
                  onChange={(e) => updateNested("seo", "metaDescription", e.target.value)}
                  placeholder="Describe your site for search results..."
                  rows={3}
                />
                <p className="text-xs text-muted-foreground">
                  Recommended: 150-160 characters. Current: {settings.seo.metaDescription.length}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="metaKeywords">Meta Keywords</Label>
                <Input
                  id="metaKeywords"
                  value={settings.seo.metaKeywords}
                  onChange={(e) => updateNested("seo", "metaKeywords", e.target.value)}
                  placeholder="agriculture, AI, farming, sustainable, EU project"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="ogImage">Open Graph Image URL</Label>
                  <Input
                    id="ogImage"
                    value={settings.seo.ogImage}
                    onChange={(e) => updateNested("seo", "ogImage", e.target.value)}
                    placeholder="https://... (1200x630px recommended)"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gaId">Google Analytics ID</Label>
                  <Input
                    id="gaId"
                    value={settings.seo.googleAnalyticsId}
                    onChange={(e) => updateNested("seo", "googleAnalyticsId", e.target.value)}
                    placeholder="G-XXXXXXXXXX"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Project Tab */}
        <TabsContent value="project">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="w-5 h-5" />
                Project Information
              </CardTitle>
              <CardDescription>EU project details and funding information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="projectNumber">Project Number</Label>
                  <Input
                    id="projectNumber"
                    value={settings.project.projectNumber}
                    onChange={(e) => updateNested("project", "projectNumber", e.target.value)}
                    placeholder="2021-1-XX-XXXXX"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fundingProgram">Funding Program</Label>
                  <Input
                    id="fundingProgram"
                    value={settings.project.fundingProgram}
                    onChange={(e) => updateNested("project", "fundingProgram", e.target.value)}
                    placeholder="Erasmus+"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="startDate">
                    <Calendar className="w-4 h-4 inline mr-2" />
                    Start Date
                  </Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={settings.project.startDate}
                    onChange={(e) => updateNested("project", "startDate", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="endDate">
                    <Calendar className="w-4 h-4 inline mr-2" />
                    End Date
                  </Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={settings.project.endDate}
                    onChange={(e) => updateNested("project", "endDate", e.target.value)}
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="coordinator">Coordinator</Label>
                  <Input
                    id="coordinator"
                    value={settings.project.coordinator}
                    onChange={(e) => updateNested("project", "coordinator", e.target.value)}
                    placeholder="Lead institution name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fundingAmount">Funding Amount</Label>
                  <Input
                    id="fundingAmount"
                    value={settings.project.fundingAmount}
                    onChange={(e) => updateNested("project", "fundingAmount", e.target.value)}
                    placeholder="€500,000"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Features Tab */}
        <TabsContent value="features">
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="w-5 h-5" />
                  Site Features
                </CardTitle>
                <CardDescription>Enable or disable various site functionalities</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Enable Analytics</Label>
                    <p className="text-sm text-muted-foreground">
                      Track page views and user interactions
                    </p>
                  </div>
                  <Switch
                    checked={settings.features.enableAnalytics}
                    onCheckedChange={(checked) =>
                      updateNested("features", "enableAnalytics", checked)
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Enable Contact Form</Label>
                    <p className="text-sm text-muted-foreground">
                      Allow visitors to send messages via contact form
                    </p>
                  </div>
                  <Switch
                    checked={settings.features.enableContactForm}
                    onCheckedChange={(checked) =>
                      updateNested("features", "enableContactForm", checked)
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Enable Comments</Label>
                    <p className="text-sm text-muted-foreground">
                      Allow visitors to comment on publications and events
                    </p>
                  </div>
                  <Switch
                    checked={settings.features.enableComments}
                    onCheckedChange={(checked) =>
                      updateNested("features", "enableComments", checked)
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Enable Newsletter</Label>
                    <p className="text-sm text-muted-foreground">
                      Show newsletter subscription form on the site
                    </p>
                  </div>
                  <Switch
                    checked={settings.features.enableNewsletter}
                    onCheckedChange={(checked) =>
                      updateNested("features", "enableNewsletter", checked)
                    }
                  />
                </div>
              </CardContent>
            </Card>

            {isAdmin && (
              <Card className="border-destructive/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-destructive">
                    <AlertTriangle className="w-5 h-5" />
                    Danger Zone
                  </CardTitle>
                  <CardDescription>Administrative controls - use with caution</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="text-destructive">Maintenance Mode</Label>
                      <p className="text-sm text-muted-foreground">
                        Put the site in maintenance mode. Only admins can access.
                      </p>
                    </div>
                    <Switch
                      checked={settings.features.maintenanceMode}
                      onCheckedChange={(checked) =>
                        updateNested("features", "maintenanceMode", checked)
                      }
                    />
                  </div>

                  {settings.features.maintenanceMode && (
                    <div className="space-y-2 pt-4 border-t">
                      <Label>Maintenance Message</Label>
                      <Textarea
                        value={settings.features.maintenanceMessage || ""}
                        onChange={(e) =>
                          updateNested("features", "maintenanceMessage", e.target.value)
                        }
                        placeholder="We'll be back shortly. We're upgrading our systems..."
                        rows={3}
                      />
                      <p className="text-xs text-muted-foreground">
                        Custom message displayed to visitors on the maintenance page
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
