import createNextIntlPlugin from "next-intl/plugin"
import type { NextConfig } from "next"
import bundleAnalyzer from "@next/bundle-analyzer"

const withNextIntl = createNextIntlPlugin("./i18n/request.ts")
const withBundleAnalyzer = bundleAnalyzer({ enabled: process.env.ANALYZE === "true" })

// Content-Security-Policy — kept permissive enough for Firebase + Google Analytics.
// Tighten 'unsafe-inline' / 'unsafe-eval' once you audit your third-party scripts.
const ContentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://apis.google.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https://firebasestorage.googleapis.com https://*.firebasestorage.app https://storage.googleapis.com https://lh3.googleusercontent.com",
  "connect-src 'self' https://*.googleapis.com https://*.google.com https://*.firebaseio.com wss://*.firebaseio.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com https://api.resend.com",
  "frame-src 'self' https://www.google.com https://maps.google.com",
  "media-src 'self' https://firebasestorage.googleapis.com https://*.firebasestorage.app",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "upgrade-insecure-requests",
].join("; ")

// CORS origin for headless / programmatic API access.
// Set CORS_ORIGIN=https://your-frontend.example.com in production.
// Accepts a comma-separated list of origins for multi-origin setups.
// When unset, no Access-Control-Allow-Origin header is emitted.
const corsOrigins =
  process.env.CORS_ORIGIN?.split(",")
    .map((o) => o.trim())
    .filter(Boolean) ?? []

const nextConfig: NextConfig = {
  // Enable standalone output for Docker deployment
  output: "standalone",
  // Allow development access from local network
  allowedDevOrigins: ["192.168.1.109", "rog-g15"],
  async headers() {
    const corsHeaders =
      corsOrigins.length > 0
        ? [
            // For simplicity we allow all listed origins; the consuming app
            // should use `credentials: "include"` only on the primary origin.
            { key: "Access-Control-Allow-Origin", value: corsOrigins[0] },
            {
              key: "Access-Control-Allow-Methods",
              value: "GET, POST, PUT, PATCH, DELETE, OPTIONS",
            },
            {
              key: "Access-Control-Allow-Headers",
              value: "Content-Type, Authorization, x-csrf-token, x-api-token",
            },
            { key: "Access-Control-Allow-Credentials", value: "true" },
            { key: "Vary", value: "Origin" },
          ]
        : []

    return [
      // CORS preflight + response headers for all API routes.
      // Enables headless consumption via Bearer token (Authorization: Bearer cms_…).
      ...(corsHeaders.length > 0 ? [{ source: "/api/(.*)", headers: corsHeaders }] : []),
      {
        source: "/(.*)",
        headers: [
          { key: "X-DNS-Prefetch-Control", value: "on" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(self), interest-cohort=()",
          },
          { key: "Content-Security-Policy", value: ContentSecurityPolicy },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
    ]
  },
  images: {
    remotePatterns: [
      // Legacy Firebase Storage URLs (firebasestorage.googleapis.com)
      {
        protocol: "https",
        hostname: "firebasestorage.googleapis.com",
        port: "",
        pathname: "/**",
      },
      // Firebase Storage URLs (.firebasestorage.app buckets)
      {
        protocol: "https",
        hostname: "*.firebasestorage.app",
        port: "",
        pathname: "/**",
      },
      // Google Cloud Storage public URLs
      {
        protocol: "https",
        hostname: "storage.googleapis.com",
        port: "",
        pathname: "/**",
      },
    ],
  },
}

export default withBundleAnalyzer(withNextIntl(nextConfig))
