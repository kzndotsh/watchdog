import { PendingRegion } from "@/shared/ui/feedback/pending-region";
import { CaseOverviewSkeleton } from "@/shared/ui/skeletons";

export function CaseOverviewPending() {
  return (
    <PendingRegion
      isLoading
      label="Loading case overview"
      fallback={<CaseOverviewSkeleton />}
    >
      {null}
    </PendingRegion>
  );
}
