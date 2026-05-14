import * as React from "react";
import { Wrench } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type UnderDevelopmentBadgeProps = {
    /** Visible text, e.g. t("common.underDevelopment") */
    label?: string;
    /** shadcn/ui Badge variants */
    variant?: "default" | "secondary" | "outline" | "destructive";
    /** Size presets */
    size?: "sm" | "md";
    /** Show an icon before the text */
    withIcon?: boolean;
    /** Optional tooltip */
    title?: string;
    className?: string;
};

export function UnderDevelopmentBadge({
    label = "Under development",
    variant = "secondary",
    size = "sm",
    withIcon = false,
    title,
    className,
}: UnderDevelopmentBadgeProps) {
    return (
        <Badge
            variant={variant}
            title={title ?? label}
            className={cn(
                "rounded-full inline-flex items-center",
                size === "sm" ? "px-3 py-1 text-xs" : "px-3.5 py-1.5 text-sm",
                className
            )}
        >
            {withIcon ? <Wrench className="mr-1 h-3.5 w-3.5" /> : null}
            {label}
        </Badge>
    );
}
