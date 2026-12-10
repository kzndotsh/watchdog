import type { ReactElement, ReactNode } from "react";

import { SidebarTrigger } from "#ui/components/sidebar";
import { cn } from "@/lib/utils";
import { AppBreadcrumbs } from "@/shared/layout/app-breadcrumbs";
import type { CountOnTrailId } from "@/shared/layout/page-trail";

type PageHeaderProps = {
  current?: ReactNode;
  /**
   * TabCount on the last crumb (hidden at 0). Use for row totals, not prose. A declared list
   * passes `<ListCount count={list.count} noun={def.noun} variant="compact" isLive={false} />`.
   */
  count?: number | ReactElement;
  /** Last-crumb id this count belongs to — hides the pill when the trail has already moved. */
  countOn?: CountOnTrailId;
  /** 404 missing-slug copy only — not page explainers. */
  description?: ReactNode;
  actions?: ReactNode;
  below?: ReactNode;
  className?: string;
};

/**
 * Sticky page header — sole top chrome for the inset.
 * Always mounts the route + Active-Case trail. Optional `below` merges a
 * second row (e.g. line tabs) into the same border-b.
 */
export function PageHeader({
  current,
  count,
  countOn,
  description,
  actions,
  below,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "border-border bg-background -mx-inset sticky top-0 z-20 flex shrink-0 flex-col border-b",
        className
      )}
    >
      <div className="pr-inset flex h-10 items-center gap-2 pl-2">
        <SidebarTrigger className="-ml-0.5 shrink-0" />

        <div className="flex min-w-0 flex-1 items-center gap-2">
          <AppBreadcrumbs current={current} count={count} countOn={countOn} />
          {description ? (
            <span className="text-muted-foreground min-w-0 truncate text-sm">
              {description}
            </span>
          ) : null}
        </div>

        {actions ? (
          <div className="flex shrink-0 items-center gap-2">{actions}</div>
        ) : null}
      </div>

      {below === undefined ? null : (
        <div className="px-tabs-inset pb-0">{below}</div>
      )}
    </div>
  );
}
