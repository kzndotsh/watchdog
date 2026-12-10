import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { IdChip } from "@/shared/ui/id-chip";
import { QueueRowMeta } from "@/shared/ui/queue-row-meta";
import { RelativeTime } from "@/shared/ui/relative-time";

type QueueRowInstantMetaProps = {
  value: string;
  id: string;
  /** What the row is about, after the time; it truncates so the row stays two lines. */
  summary?: ReactNode;
  className?: string;
};

/** A Queue row's second line: relative time · summary, with the IdChip on the trailing edge. */
export function QueueRowInstantMeta({
  value,
  id,
  summary,
  className,
}: QueueRowInstantMetaProps) {
  const hasSummary =
    summary !== undefined && summary !== null && summary !== "";
  return (
    <QueueRowMeta className={cn("flex-nowrap gap-x-1.5", className)}>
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
      {/* The chip renders inside a tooltip wrapper, so the wrapper here takes the push. */}
      <span className="ml-auto flex shrink-0 pl-1">
        <IdChip value={id} isCopyable className="opacity-80" />
      </span>
    </QueueRowMeta>
  );
}
