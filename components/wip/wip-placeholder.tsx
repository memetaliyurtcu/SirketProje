import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";

interface WipPlaceholderProps {
  label?: string;
  title?: string;
  description?: string;
  className?: string;
  showIcon?: boolean;
  minHeight?: string;
}

export function WipPlaceholder({
  label = "Asset Pending",
  title,
  description,
  className,
  showIcon = true,
  minHeight
}: WipPlaceholderProps) {
  return (
    <div className={cn(
      "flex flex-col items-center justify-center bg-muted/30 border-2 border-dashed border-muted rounded-lg w-full h-full p-4 text-center",
      minHeight,
      className
    )}>
      {showIcon && <ImageOff className="w-6 h-6 text-muted-foreground/40 mb-1" />}
      {title && <h3 className="text-lg font-semibold text-foreground mb-1">{title}</h3>}
      {description && <p className="text-sm text-muted-foreground mb-3 max-w-md">{description}</p>}
      {!title && <span className="text-[10px] text-muted-foreground/50 font-medium">{label}</span>}
    </div>
  );
}
