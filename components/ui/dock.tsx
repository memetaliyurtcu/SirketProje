"use client";

import { cn } from "@/lib/utils";
import {
  AnimatePresence,
  MotionValue,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import Link from "next/link";
import React, { useRef, useState } from "react";

export interface DockProps {
  className?: string;
  iconSize?: number;
  iconMagnification?: number;
  iconDistance?: number;
  children: React.ReactNode;
}

const DEFAULT_ICON_SIZE = 40;
const DEFAULT_ICON_MAGNIFICATION = 60;
const DEFAULT_ICON_DISTANCE = 140;

export const Dock = React.forwardRef<HTMLDivElement, DockProps>(
  (
    {
      className,
      iconSize = DEFAULT_ICON_SIZE,
      iconMagnification = DEFAULT_ICON_MAGNIFICATION,
      iconDistance = DEFAULT_ICON_DISTANCE,
      children,
    },
    ref,
  ) => {
    const mousex = useMotionValue(Infinity);

    const renderChildren = () => {
      return React.Children.map(children, (child) => {
        if (React.isValidElement(child)) {
          return React.cloneElement(child, {
            mousex,
            iconSize,
            iconMagnification,
            iconDistance,
          } as any);
        }
        return child;
      });
    };

    return (
      <motion.div
        ref={ref}
        onMouseMove={(e) => mousex.set(e.pageX)}
        onMouseLeave={() => mousex.set(Infinity)}
        className={cn(
          "mx-auto flex h-16 items-end gap-2 rounded-2xl bg-gray-50/50 px-2 pb-2 dark:bg-neutral-900/50 backdrop-blur-md border border-white/20 dark:border-white/10 shadow-lg",
          className,
        )}
      >
        {renderChildren()}
      </motion.div>
    );
  },
);

Dock.displayName = "Dock";

export interface DockIconProps {
  children: React.ReactNode;
  className?: string;
  mousex?: MotionValue;
  iconSize?: number;
  iconMagnification?: number;
  iconDistance?: number;
  onClick?: () => void;
  tooltip?: string;
}

export const DockIcon = ({
  children,
  className,
  onClick,
  mousex,
  iconSize = DEFAULT_ICON_SIZE,
  iconMagnification = DEFAULT_ICON_MAGNIFICATION,
  iconDistance = DEFAULT_ICON_DISTANCE,
  tooltip,
}: DockIconProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);

  const distance = useTransform(mousex!, (val) => {
    const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
    return val - bounds.x - bounds.width / 2;
  });

  const widthSync = useTransform(
    distance,
    [-iconDistance, 0, iconDistance],
    [iconSize, iconMagnification, iconSize],
  );

  const width = useSpring(widthSync, {
    mass: 0.1,
    stiffness: 150,
    damping: 12,
  });

  return (
    <div className="relative group flex flex-col items-center">
      {/* Tooltip */}
      {tooltip && (
        <AnimatePresence>
            <motion.div
              initial={{ opacity: 0, y: 10, x: "-50%" }}
              animate={{ opacity: 1, y: 0, x: "-50%" }}
              exit={{ opacity: 0, y: 2, x: "-50%" }}
              className={cn(
                "absolute -top-8 left-1/2 -translate-x-1/2 w-auto whitespace-nowrap rounded-md bg-gray-900 px-2 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 dark:bg-gray-50 dark:text-gray-900 pointer-events-none z-50",
                !isHovered && "hidden" // Helper to ensure it hides when not hovered if motion fails
              )}
            >
              {tooltip}
            </motion.div>
        </AnimatePresence>
      )}

      <motion.div
        ref={ref}
        style={{ width: width, height: width }}
        onClick={onClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={cn(
          "flex aspect-square cursor-pointer items-center justify-center rounded-full bg-white dark:bg-neutral-800 shadow-sm hover:shadow-md border border-black/5 dark:border-white/10",
          className,
        )}
      >
        {children}
      </motion.div>
    </div>
  );
};

DockIcon.displayName = "DockIcon";
