import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { QueueRowMeta } from "@/shared/ui/queue/queue-row-meta";
import { RelativeTime } from "@/shared/ui/time/relative-time";

type QueueRowInstantMetaProps = {
  value: string;
  /** What the row is about, after the time; it truncates so the row stays two lines. */
  summary?: ReactNode;
  className?: string;
};

/**
 * A Queue row's second line: relative time · summary. The row carries no id: the Detail header
 * shows it and the row's context menu copies it (`queueRowCopyActions`).
 */
export function QueueRowInstantMeta({
  value,
  summary,
  className,
}: QueueRowInstantMetaProps) {
  const hasSummary =
    summary !== undefined && summary !== null && summary !== "";
  return (
    <QueueRowMeta className={cn("flex-nowrap", className)}>
      <span className="shrink-0">
        <RelativeTime value={value} />
      </span>
      {hasSummary ? (
        <>
          <span aria-hidden>·</span>
          <span className="text-fg-secondary min-w-0 truncate font-sans text-xs">
            {summary}
          </span>
        </>
      ) : null}
    </QueueRowMeta>
  );
}
