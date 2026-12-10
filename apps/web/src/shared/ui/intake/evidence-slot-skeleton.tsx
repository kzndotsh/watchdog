import { PaperclipIcon } from "lucide-react";

import { Skeleton } from "#ui/components/skeleton";
import { cn } from "@/lib/utils";
import { WithTooltip } from "@/shared/ui/display/with-tooltip";
import { LoadingRegion } from "@/shared/ui/feedback/loading-region";
import { EVIDENCE_PICKER_TRIGGER_CLASS } from "@/shared/ui/intake/evidence-picker-trigger-class";

type EvidenceSlotSkeletonProps = {
  mode: "cite" | "pick";
  citeCount?: number;
  className?: string;
};

/** Loading shell beside confidence — matches picker trigger or cite chips. */
export function EvidenceSlotSkeleton({
  mode,
  citeCount = 1,
  className,
}: EvidenceSlotSkeletonProps) {
  if (mode === "cite") {
    const count = Math.max(citeCount, 1);
    return (
      <LoadingRegion
        label="Loading evidence"
        className={cn("flex min-w-0 flex-wrap items-center gap-1.5", className)}
      >
        <WithTooltip content="Evidence" shouldWrapSpan className="inline-flex">
          <PaperclipIcon
            aria-hidden
            className="text-muted-foreground size-3.5 shrink-0"
          />
        </WithTooltip>
        {Array.from({ length: count }).map((_, index) => (
          <Skeleton key={index} className="h-5 w-24 rounded-md" />
        ))}
      </LoadingRegion>
    );
  }

  return (
    <LoadingRegion
      label="Loading evidence"
      className={cn("flex min-w-0 items-center", className)}
    >
      <Skeleton
        className={cn(EVIDENCE_PICKER_TRIGGER_CLASS, "w-14 border-dashed")}
      />
    </LoadingRegion>
  );
}
