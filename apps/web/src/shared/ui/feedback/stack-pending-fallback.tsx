import { PendingRegion } from "@/shared/ui/feedback/pending-region";
import { StackBodySkeleton } from "@/shared/ui/skeletons";

export function stackPendingFallback(sections?: number) {
  return (
    <PendingRegion
      isLoading
      label="Loading content"
      fallback={<StackBodySkeleton sections={sections} />}
    >
      {null}
    </PendingRegion>
  );
}
