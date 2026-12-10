import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { DetailContextLine } from "@/shared/ui/detail/detail-context-line";
import { IdChip } from "@/shared/ui/display/id-chip";

type DetailContextHeaderProps = {
  children: ReactNode;
  /** The open record's id, copyable on the trailing edge: Queue rows do not carry it. */
  id?: string;
  className?: string;
};

/** First row of split detail — height/border aligned with `QueueHeader`. */
export function DetailContextHeader({
  children,
  id,
  className,
}: DetailContextHeaderProps) {
  return (
    <div
      className={cn(
        "border-border px-inset flex h-10 shrink-0 items-center border-b",
        className
      )}
    >
      <DetailContextLine className="min-w-0 flex-1 flex-nowrap overflow-hidden">
        {children}
      </DetailContextLine>
      {id === undefined ? null : (
        <span className="ml-2 flex shrink-0">
          <IdChip value={id} isCopyable />
        </span>
      )}
    </div>
  );
}
