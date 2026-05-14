"use client"

import React, { useMemo, useState } from "react"
import { ComposableMap, Geographies, Geography, ZoomableGroup, Graticule } from "react-simple-maps"
import { scaleLinear } from "d3-scale"
import { Plus, Minus, RotateCcw } from "lucide-react"
import { getIsoNumeric } from "@/lib/country-iso"

interface WorldMapProps {
    data: Array<{ name: string; value: number }>
}

// Using a map source that uses ISO 3166-1 numeric codes for IDs (standard for world-atlas)
const GEO_URL = "https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-50m.json"

export function WorldMap({ data }: WorldMapProps) {
    const [position, setPosition] = useState({ coordinates: [0, 0] as [number, number], zoom: 2 })
    const [tooltip, setTooltip] = useState<{ x: number, y: number, name: string, value: number, code: string } | null>(null)

    // Pre-process data to map ISO-2 (from analytics) to ISO Numeric (for map)
    // We use string keys for the map to handle "004" vs 4 correctly if we cast map IDs to string
    const dataMap = useMemo(() => {
        const map = new Map<string, { value: number, iso2: string }>()
        data.forEach(d => {
            // d.name is ISO-2 (e.g. "US")
            const numeric = getIsoNumeric(d.name)
            if (numeric) {
                // Map allows strictly formatted numeric strings
                // world-atlas IDs can be strings.
                // We will strip leading zeros for flexible matching if needed, but standard is usually 3 digits or just number.
                // Let's store both padded "840" and number "840" to be safe?
                // No, usually best to just handle lookup.
                // Let's store by string representation of the number (no leading zeros) AND full string just in case.

                // Actually, let's normalize to string without leading zeros for the map key if typical
                // But "004" is Afghanistan.
                // Let's assume we store the "004" from our helper.
                map.set(numeric, { value: d.value, iso2: d.name })
                // Remove leading zeros for alternative matching (e.g. "004" -> "4")
                const param = parseInt(numeric, 10).toString()
                if (param !== numeric) {
                    map.set(param, { value: d.value, iso2: d.name })
                }
            }
        })
        return map
    }, [data])

    const colorScale = useMemo(() => {
        const max = Math.max(...data.map(d => d.value), 0)
        return scaleLinear<string>()
            .domain([0, max || 1])
            .range(["#f1f5f9", "#0ea5e9"]) // slate-100 to sky-500
    }, [data])

    const handleZoomIn = () => {
        if (position.zoom >= 4) return
        setPosition(pos => ({ ...pos, zoom: pos.zoom * 1.5 }))
    }

    const handleZoomOut = () => {
        if (position.zoom <= 1) return
        setPosition(pos => ({ ...pos, zoom: pos.zoom / 1.5 }))
    }

    const handleMoveEnd = (position: { coordinates: [number, number]; zoom: number }) => {
        setPosition(position)
    }

    const handleReset = () => {
        setPosition({ coordinates: [0, 0], zoom: 1 })
    }

    return (
        <div className="w-full h-full min-h-[350px] bg-background relative group overflow-hidden">

            {/* Zoom Controls */}
            <div className="absolute top-4 right-4 flex flex-col gap-1 bg-background/90 backdrop-blur-sm border rounded-md shadow-sm z-10 transition-opacity opacity-0 group-hover:opacity-100 p-1">
                <button
                    onClick={handleZoomIn}
                    className="p-1.5 hover:bg-muted rounded-sm transition-colors text-muted-foreground hover:text-foreground"
                    title="Zoom In"
                >
                    <Plus className="w-4 h-4" />
                </button>
                <button
                    onClick={handleZoomOut}
                    className="p-1.5 hover:bg-muted rounded-sm transition-colors text-muted-foreground hover:text-foreground"
                    title="Zoom Out"
                >
                    <Minus className="w-4 h-4" />
                </button>
                <div className="h-px bg-border my-0.5" />
                <button
                    onClick={handleReset}
                    className="p-1.5 hover:bg-muted rounded-sm transition-colors text-muted-foreground hover:text-foreground"
                    title="Reset View"
                >
                    <RotateCcw className="w-4 h-4" />
                </button>
            </div>

            {/* Map */}
            <ComposableMap
                projectionConfig={{ rotate: [-10, 0, 0], scale: 147 }}
                className="w-full h-full"
            >
                <ZoomableGroup
                    zoom={position.zoom}
                    center={position.coordinates}
                    onMoveEnd={handleMoveEnd}
                    maxZoom={5}
                >
                    <Graticule stroke="var(--border)" strokeWidth={0.5} />
                    <Geographies geography={GEO_URL}>
                        {({ geographies }) =>
                            geographies.map((geo) => {
                                // geo.id is usually the ISO Numeric code (e.g. "840" or 840)
                                const geoId = String(geo.id)
                                const mapped = dataMap.get(geoId)
                                const value = mapped?.value || 0
                                const countryName = geo.properties.name
                                const iso2 = mapped?.iso2

                                return (
                                    <Geography
                                        key={geo.rsmKey}
                                        geography={geo}
                                        fill={value > 0 ? colorScale(value) : "var(--muted)"}
                                        stroke="var(--background)"
                                        strokeWidth={0.5}
                                        style={{
                                            default: { outline: "none", transition: "all 250ms" },
                                            hover: { fill: "#38bdf8", outline: "none", cursor: "pointer" },
                                            pressed: { outline: "none" },
                                        }}
                                        onMouseEnter={() => { }}
                                        onMouseMove={(event) => {
                                            // Using fixed positioning for tooltip
                                            setTooltip({
                                                x: event.clientX,
                                                y: event.clientY,
                                                name: countryName,
                                                value: value,
                                                code: iso2 || "" // Flag needs iso2
                                            })
                                        }}
                                        onMouseLeave={() => {
                                            setTooltip(null)
                                        }}
                                    />
                                )
                            })
                        }
                    </Geographies>
                </ZoomableGroup>
            </ComposableMap>

            {/* Custom Tooltip */}
            {tooltip && (
                <div
                    className="fixed z-50 pointer-events-none bg-popover/95 text-popover-foreground text-xs rounded-md shadow-xl border border-border p-2 flex items-center gap-2 backdrop-blur-sm"
                    style={{
                        left: tooltip.x + 15,
                        top: tooltip.y + 15
                    }}
                >
                    {tooltip.code && (
                        <img
                            src={`https://flagcdn.com/w20/${tooltip.code.toLowerCase()}.png`}
                            alt={tooltip.code}
                            className="w-5 h-[15px] object-cover rounded-[2px] shadow-sm"
                            onError={(e) => (e.currentTarget.style.display = 'none')}
                        />
                    )}
                    <div className="flex flex-col">
                        <span className="font-semibold">{tooltip.name}</span>
                        <span className="text-muted-foreground">
                            Visitors: <span className="text-foreground font-bold">{tooltip.value}</span>
                        </span>
                    </div>
                </div>
            )}

            {/* Legend */}
            <div className="absolute bottom-4 left-4 bg-background/90 backdrop-blur-sm border rounded-md p-2 shadow-sm text-xs z-10 flex flex-col gap-1 pointer-events-none">
                <span className="font-medium text-muted-foreground">Visitor Scale</span>
                <div className="flex items-center gap-2">
                    <span className="text-[10px] text-muted-foreground">0</span>
                    <div className="h-2 w-24 rounded-full bg-gradient-to-r from-slate-100 to-sky-500 border" />
                    <span className="text-[10px] text-muted-foreground">{Math.max(...data.map(d => d.value), 0) || 1}+</span>
                </div>
            </div>

        </div>
    )
}
