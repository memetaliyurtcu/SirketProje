"use client";

import { DockVertical } from "@/components/dock-vertical";
import {
  DELIVERABLE_ITEMS,
  DeliverableItem,
} from "@/lib/deliverables-config";
import {
  BookOpen,
  Brain,
  Calendar,
  Cpu,
  FlaskConical,
  Beaker,
  Presentation,
  Smartphone,
  Users,
  Video,
  LucideIcon,
  LayoutGrid,
} from "lucide-react";
import React, { useState, useEffect } from "react";

const ICON_MAP: Record<string, LucideIcon> = {
  FlaskConical: FlaskConical,
  Beaker: Beaker,
  Brain: Brain,
  Cpu: Cpu,
  Users: Users,
  Presentation: Presentation,
  Calendar: Calendar,
  Smartphone: Smartphone,
  BookOpen: BookOpen,
  Video: Video,
};

interface DeliverablesDockProps {
  /** Map of title translations: id -> translated title */
  titles: Record<string, string>;
  className?: string;
  onViewAllClick?: () => void;
}

export function DeliverablesDock({
  titles,
  className,
  onViewAllClick,
}: DeliverablesDockProps) {
  const [activeDeliverable, setActiveDeliverable] = useState<string | null>(
    DELIVERABLE_ITEMS[0]?.id || null
  );

  useEffect(() => {
    // Create intersection observer to track which deliverable section is in view
    const observerOptions = {
      root: null,
      rootMargin: "-50% 0px -50% 0px",
      threshold: 0,
    };

    const observer = new IntersectionObserver((entries) => {
      // Find the first visible section
      const visibleEntry = entries.find((entry) => entry.isIntersecting);
      if (visibleEntry) {
        const anchorId = visibleEntry.target.id;
        const deliverable = DELIVERABLE_ITEMS.find(
          (item) => item.anchorId === anchorId
        );
        if (deliverable) {
          setActiveDeliverable(deliverable.id);
        }
      }
    }, observerOptions);

    // Observe all deliverable anchor elements
    DELIVERABLE_ITEMS.forEach((item) => {
      const element = document.getElementById(item.anchorId);
      if (element) {
        observer.observe(element);
      }
    });

    return () => {
      observer.disconnect();
    };
  }, []);

  const scrollToDeliverable = (anchorId: string) => {
    const element = document.getElementById(anchorId);
    if (element) {
      const yOffset = -50;
      const y =
        element.getBoundingClientRect().top + window.scrollY + yOffset;
      window.scrollTo({ top: y, behavior: "smooth" });
    }
  };

  return (
    <div className="fixed left-0 top-1/2 -translate-y-1/2 z-40 ml-4">
      <DockVertical
        items={DELIVERABLE_ITEMS.map((item) => {
          const Icon = ICON_MAP[item.iconName] || FlaskConical;
          return {
            icon: <Icon className="h-5 w-5" />,
            label: titles[item.id] || item.id,
            onClick: () => scrollToDeliverable(item.anchorId),
            isActive: activeDeliverable === item.id,
          };
        })}
        magnification={1.3}
        distance={80}
      />
    </div>
  );
}

