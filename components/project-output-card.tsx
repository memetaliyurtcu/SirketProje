import type { LucideIcon } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import AnimatedCard from "@/components/animated-card"
import ScrollReveal from "@/components/scroll-reveal"
import { cn } from "@/lib/utils"

export interface ProjectOutput {
    id?: string
    title: string
    description: string
    icon: LucideIcon
    status: string
    details?: string
}

interface ProjectOutputCardProps {
    output: ProjectOutput
    variant?: "default" | "compact"
    className?: string
}

const statusColors: Record<string, string> = {
    "Complete": "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    "In Development": "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    "In Progress": "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
    "Ongoing": "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    "Planned": "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400",
}

function getStatusColor(status: string): string {
    // Check for exact match first
    if (statusColors[status]) return statusColors[status]

    // Check for partial matches (for translated status strings)
    const lowerStatus = status.toLowerCase()
    if (lowerStatus.includes("development")) return statusColors["In Development"]
    if (lowerStatus.includes("progress")) return statusColors["In Progress"]
    if (lowerStatus.includes("ongoing")) return statusColors["Ongoing"]
    if (lowerStatus.includes("complete")) return statusColors["Complete"]
    if (lowerStatus.includes("planned")) return statusColors["Planned"]

    return "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400"
}

export function ProjectOutputCard({ output, variant = "default", className }: ProjectOutputCardProps) {
    const Icon = output.icon

    if (variant === "compact") {
        return (
            <AnimatedCard className={cn("h-full", className)}>
                <Card className="h-full border-border/50 hover:shadow-lg transition-all">
                    <CardHeader className="pb-2">
                        <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-3">
                            <Icon className="w-6 h-6 text-primary" />
                        </div>
                        <CardTitle className="text-lg">{output.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground text-sm mb-3">{output.description}</p>
                        <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(output.status)}`}>
                            {output.status}
                        </span>
                    </CardContent>
                </Card>
            </AnimatedCard>
        )
    }

    return (
        <AnimatedCard className={cn("h-full", className)}>
            <Card className="h-full border-border/50 hover:shadow-lg transition-all">
                <CardHeader>
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                            <Icon className="w-5 h-5 text-primary" />
                        </div>
                        {output.id && (
                            <span className="text-xs font-mono text-muted-foreground bg-muted px-2 py-1 rounded">
                                {output.id}
                            </span>
                        )}
                    </div>
                    <CardTitle className="text-lg">{output.title}</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                    <p className="text-muted-foreground text-sm mb-3">{output.description}</p>
                    {output.details && (
                        <p className="text-muted-foreground text-xs mb-3">{output.details}</p>
                    )}
                    <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(output.status)}`}>
                        {output.status}
                    </span>
                </CardContent>
            </Card>
        </AnimatedCard>
    )
}

interface ProjectOutputsGridProps {
    outputs: ProjectOutput[]
    sectionLabel?: string
    sectionTitle?: string
    sectionDesc?: string
    className?: string
    variant?: "default" | "compact"
    columns?: 2 | 3 | 4
    withBackground?: boolean
}

export function ProjectOutputsGrid({
    outputs,
    sectionLabel = "Deliverables",
    sectionTitle = "Project Outputs",
    sectionDesc = "Tangible outputs being developed throughout the project lifecycle.",
    className,
    variant = "default",
    columns = 3,
    withBackground = true,
}: ProjectOutputsGridProps) {
    const gridCols = columns === 2
        ? "md:grid-cols-2"
        : columns === 4
            ? "sm:grid-cols-2 lg:grid-cols-4"
            : "md:grid-cols-2 lg:grid-cols-3"

    return (
        <section className={cn(withBackground ? "py-20 bg-muted/30" : "py-20", className)}>
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                <ScrollReveal>
                    <div className="text-center mb-12">
                        <span className="text-primary font-medium mb-4 block">{sectionLabel}</span>
                        <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">{sectionTitle}</h2>
                        <p className="text-muted-foreground max-w-2xl mx-auto">
                            {sectionDesc}
                        </p>
                    </div>
                </ScrollReveal>

                <div className={`grid ${gridCols} gap-6`}>
                    {outputs.map((output, index) => (
                        <ScrollReveal key={output.id || index} delay={index * 0.1}>
                            <ProjectOutputCard output={output} variant={variant} />
                        </ScrollReveal>
                    ))}
                </div>
            </div>
        </section>
    )
}
