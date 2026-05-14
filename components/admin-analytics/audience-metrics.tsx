"use client"

import { DailyAnalyticsStats, AnalyticsEvent } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts"
import { Globe, ArrowUpRight } from "lucide-react"
import { WorldMap } from "./world-map"

interface AudienceMetricsProps {
  data: DailyAnalyticsStats[]
  trafficLogs?: AnalyticsEvent[]
}

const COLORS = ['#0ea5e9', '#22c55e', '#eab308', '#f97316', '#ef4444', '#8b5cf6']

export function AudienceMetrics({ data, trafficLogs = [] }: AudienceMetricsProps) {
  
  // -- Aggregate Data --
  const countryStats: Record<string, number> = {}
  const referrerStats: Record<string, number> = {}

  // 1. Try Daily Stats Aggregation
  data.forEach(day => {
    if (day.viewsByCountry) {
      Object.entries(day.viewsByCountry).forEach(([country, count]) => {
        countryStats[country] = (countryStats[country] || 0) + count
      })
    }
    if (day.viewsByReferrer) {
      Object.entries(day.viewsByReferrer).forEach(([ref, count]) => {
        const cleanRef = ref.replace(/_DOT_/g, ".")
        referrerStats[cleanRef] = (referrerStats[cleanRef] || 0) + count
      })
    }
  })

  // 2. Fallback to Logs if Daily Stats are empty (e.g., new feature)
  if (Object.keys(countryStats).length === 0 && trafficLogs.length > 0) {
    trafficLogs.forEach(log => {
      if (log.country) {
        countryStats[log.country] = (countryStats[log.country] || 0) + 1
      }
      if (log.referrerDomain) {
        referrerStats[log.referrerDomain] = (referrerStats[log.referrerDomain] || 0) + 1
      }
    })
  }

  // Rank and Sort
  const topCountries = Object.entries(countryStats)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
  // .slice(0, 5) // Don't slice for the map, or maybe slice for the list but pass all to map

  // For the list below the map, we might want just top 5
  const topCountriesList = topCountries.slice(0, 5)

  const topReferrers = Object.entries(referrerStats)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5)

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* Top Countries Map & List */}
      <Card className="flex flex-col">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-primary" />
            Top Countries
          </CardTitle>
          <CardDescription>Where your visitors are coming from</CardDescription>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col gap-6">
          {topCountries.length > 0 ? (
            <>
              {/* Map Visualization */}
              <div className="h-62.5 w-full rounded-md border overflow-hidden">
                <WorldMap data={topCountries} />
              </div>

              {/* List of Top Countries */}
              <div className="space-y-3">
                {topCountriesList.map((country, i) => (
                  <div key={country.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-muted-foreground w-4 text-center">{i + 1}</span>
                      <div className="flex items-center gap-2">
                        <img
                          src={`https://flagcdn.com/w20/${country.name.toLowerCase()}.png`}
                          alt={country.name}
                          className="w-5 h-3.75 object-cover rounded-[2px] shadow-sm"
                          onError={(e) => (e.currentTarget.style.display = 'none')}
                        />
                         <span className="text-sm font-medium">{country.name}</span>
                       </div>
                     </div>
                     <span className="text-sm font-bold">{country.value}</span>
                   </div>
                 ))}
                {topCountries.length > 5 && (
                  <p className="text-xs text-center text-muted-foreground pt-2">
                    + {topCountries.length - 5} more countries
                  </p>
                )}
              </div>
            </>
          ) : (
              <div className="h-75 flex items-center justify-center text-muted-foreground text-sm">
              No location data recorded yet.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Traffic Sources */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ArrowUpRight className="w-5 h-5 text-primary" />
            Traffic Sources
          </CardTitle>
          <CardDescription>Top referring domains</CardDescription>
        </CardHeader>
        <CardContent>
           <div className="space-y-4">
             {topReferrers.length > 0 ? (
               topReferrers.map((ref, i) => (
                 <div key={ref.name} className="flex items-center justify-between">
                   <div className="flex items-center gap-3">
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-muted text-muted-foreground text-xs font-medium">
                        {i + 1}
                      </span>
                     <span className="text-sm font-medium truncate max-w-50" title={ref.name}>
                        {ref.name === "direct" || ref.name === "" ? "Direct / None" : ref.name}
                      </span>
                   </div>
                   <div className="flex items-center gap-4">
                      {/* Simple visual bar */}
                      <div className="w-24 h-2 bg-muted rounded-full overflow-hidden hidden sm:block">
                        <div 
                          className="h-full bg-primary" 
                          style={{ width: `${(ref.value / topReferrers[0].value) * 100}%` }}
                        />
                      </div>
                      <span className="text-sm text-muted-foreground w-12 text-right">{ref.value}</span>
                   </div>
                 </div>
               ))
             ) : (
                <div className="h-62.5 flex items-center justify-center text-muted-foreground text-sm">
                  No referral data recorded yet.
                </div>
             )}
           </div>
        </CardContent>
      </Card>
    </div>
  )
}
