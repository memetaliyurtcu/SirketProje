/**
 * Funnel analysis types and helpers.
 *
 * A funnel is an ordered list of steps. Each step matches analytics events
 * by event type and/or path prefix. The funnel API queries the
 * analyticsEvents collection to find sessions that reached each step in
 * order, then computes conversion and drop-off rates.
 */

export interface FunnelStep {
  /** Human-readable label shown in the UI */
  label: string
  /** analytics event type to match (e.g. "page_view", "download_click") */
  eventType?: string
  /** URL path prefix to match (e.g. "/en/downloads") */
  path?: string
}

export interface FunnelStepResult {
  label: string
  count: number
  /** Conversion rate relative to step 1 (100% for step 1) */
  conversionRate: number
  /** Drop-off rate relative to the previous step (0 for step 1) */
  dropOff: number
}

export interface FunnelResult {
  steps: FunnelStepResult[]
  totalSessions: number
  period: { from: string; to: string }
}

export interface FunnelDefinition {
  name: string
  steps: FunnelStep[]
  /** Days to look back. Default: 30. */
  days?: number
}
