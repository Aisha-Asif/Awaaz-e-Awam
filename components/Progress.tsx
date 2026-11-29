"use client";

// Progress: the interview progress bar with optional label, clamped to 0-100.
import { HTMLAttributes, forwardRef } from "react";

interface ProgressProps extends HTMLAttributes<HTMLDivElement> {
  value: number;
  max?: number;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  label?: string;
}

export const Progress = forwardRef<HTMLDivElement, ProgressProps>(
  ({ value, max = 100, size = "md", showLabel = false, label, className = "", ...props }, ref) => {
    const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

    const sizes = {
      sm: "h-2",
      md: "h-3",
      lg: "h-4",
    };

    return (
      <div ref={ref} className={className} {...props}>
        {(showLabel || label) && (
          <div className="flex items-center justify-between text-sm mb-2.5 font-semibold font-body">
            <span className="text-text">{label || `Progress: ${Math.round(percentage)}%`}</span>
            {showLabel && (
              <span className="rounded-pill bg-mustard-light px-3 py-0.5 text-mustard-dark tabular-nums">
                {Math.min(value, max)} of {max}
              </span>
            )}
          </div>
        )}
        <div className={`w-full bg-paper-subtle rounded-pill overflow-hidden ${sizes[size]}`}>
          <div
            className="h-full rounded-pill bg-gradient-to-r from-leaf to-brand transition-all duration-500 ease-out shadow-[inset_-6px_0_0_theme(colors.mustard)]"
            style={{ width: `${percentage}%` }}
            role="progressbar"
            aria-valuenow={value}
            aria-valuemin={0}
            aria-valuemax={max}
            aria-label={label || "Progress"}
          />
        </div>
      </div>
    );
  },
);

Progress.displayName = "Progress";
