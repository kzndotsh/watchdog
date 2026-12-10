import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { SectionLabel } from "@/shared/ui/display/section-label";

type QueueHeaderProps = {
  label: string;
  count?: ReactNode;
  actions?: ReactNode;
  className?: string;
};

/**
 * Queue column title (normal-case SectionLabel) + optional mono count / actions.
 * Used at the top of the Queue column in every SplitView.
 */
export function QueueHeader({
  label,
  count,
  actions,
  className,
}: QueueHeaderProps) {
  return (
    <div
      className={cn(
        "border-border px-inset flex h-10 shrink-0 items-center justify-between gap-2 border-b",
        className
      )}
    >
      <SectionLabel as="span">{label}</SectionLabel>
      <div className="flex items-center gap-2">
        {count === undefined ? null : (
          <span className="text-2xs text-muted-foreground font-mono tabular-nums">
            {count}
          </span>
        )}
        {actions}
      </div>
    </div>
  );
}
