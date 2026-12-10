import { Page } from "@/shared/layout/page";
import { PageHeader } from "@/shared/layout/page-header";
import { PendingRegion } from "@/shared/ui/feedback/pending-region";
import { QueueSkeleton, StackBodySkeleton } from "@/shared/ui/skeletons";

export type RoutePendingVariant = "queue" | "stack";

/**
 * Shared route pendingComponent for data-bearing pages.
 * Keeps Page + PageHeader chrome (static shell); only the body slot skeletons.
 * Trail still paints from the route (the Case slug is in the URL).
 *
 * - `queue` — Queue+Detail pages (Collect, Triage, …)
 * - `stack` — tabbed / dashboard-style pages (prefer omitting pending when loader is thin)
 */
export function RoutePending({
  variant = "queue",
}: {
  variant?: RoutePendingVariant;
} = {}) {
  return (
    <Page density={variant === "queue" ? "split" : undefined}>
      <PageHeader />
      <div className="min-h-0 flex-1 overflow-hidden">
        {variant === "queue" ? (
          <PendingRegion
            isLoading
            label="Loading queue"
            fallback={<QueueSkeleton rows={10} />}
          >
            {null}
          </PendingRegion>
        ) : (
          <PendingRegion
            isLoading
            label="Loading content"
            fallback={<StackBodySkeleton />}
          >
            {null}
          </PendingRegion>
        )}
      </div>
    </Page>
  );
}
