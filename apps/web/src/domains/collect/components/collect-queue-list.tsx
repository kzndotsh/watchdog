import { EyeOffIcon } from "lucide-react";

import type { CollectRow, CollectState } from "@/domains/collect/types";
import { outcomeDisplay } from "@/domains/jobs/lib/playbook-run-view";
import type { ListDensity } from "@/shared/lib/list/list-display-store";
import { queueRowCopyActions } from "@/shared/lib/queue-row-actions";
import { ActionsContextMenu } from "@/shared/ui/actions/actions-context-menu";
import { Chip } from "@/shared/ui/display/chip";
import { StatusDot } from "@/shared/ui/display/status-dot";
import { groupItemsByDay } from "@/shared/ui/queue/group-by-day";
import { QueueDayGroup } from "@/shared/ui/queue/queue-day-group";
import { QueueRow } from "@/shared/ui/queue/queue-row";
import { QueueRowInstantMeta } from "@/shared/ui/queue/queue-row-instant-meta";
import { QueueRowTitle } from "@/shared/ui/queue/queue-row-title";
import { StatusBadge, type DisplayStatus } from "@/shared/ui/vocab";

function collectStateToDisplayStatus(
  state: Exclude<CollectState, "hidden">
): DisplayStatus {
  switch (state) {
    case "queued": {
      return "queued";
    }
    case "running": {
      return "running";
    }
    case "unprocessed": {
      return "pending";
    }
    case "landed": {
      return "succeeded";
    }
    case "failed": {
      return "failed";
    }
    case "cancelled": {
      return "cancelled";
    }
    default: {
      const _exhaustive: never = state;
      return _exhaustive;
    }
  }
}

function collectStateIsLive(state: CollectState): boolean {
  return state === "queued" || state === "running";
}

export type CollectQueueListProps = {
  rows: readonly CollectRow[];
  selectedId: string | null;
  /** The list's Display options density (`useListDisplay`). */
  density?: ListDensity;
  onSelect: (id: string) => void;
};

/** A finished run that did not fully succeed says so on its row; a clean run needs no word. */
function runOutcomeChip(row: CollectRow) {
  const outcome = row.recipe?.outcome;
  if (outcome === undefined || outcome === null || outcome === "succeeded") {
    return null;
  }
  const display = outcomeDisplay(outcome);
  return display === null ? null : (
    <StatusBadge status={display.status} className="shrink-0">
      {display.label}
    </StatusBadge>
  );
}

export function CollectQueueList({
  rows,
  selectedId,
  density = "comfortable",
  onSelect,
}: CollectQueueListProps) {
  const days = groupItemsByDay([...rows], (row) => row.when);

  return (
    <div role="listbox" aria-label="Collect items">
      {days.map((day) => (
        <QueueDayGroup key={day.key} label={day.label} count={day.items.length}>
          {day.items.map((row) => {
            const live = collectStateIsLive(row.state);
            return (
              <ActionsContextMenu
                key={row.id}
                actions={queueRowCopyActions({ id: row.id, param: "id" })}
                trigger={<li />}
              >
                <QueueRow
                  role="option"
                  aria-selected={row.id === selectedId}
                  isSelected={row.id === selectedId}
                  isLive={live}
                  onClick={() => {
                    onSelect(row.id);
                  }}
                  className={density === "compact" ? "py-0.5" : "py-2"}
                  trailing={
                    row.state === "hidden" ? (
                      <EyeOffIcon
                        role="img"
                        aria-label="Hidden"
                        className="text-muted-foreground size-3 shrink-0"
                        strokeWidth={2.25}
                      />
                    ) : (
                      <StatusDot
                        status={collectStateToDisplayStatus(row.state)}
                        shouldPulse={row.state === "running"}
                      />
                    )
                  }
                >
                  <div className="flex min-w-0 items-center gap-1.5">
                    <QueueRowTitle>{row.title}</QueueRowTitle>
                    {row.recipe === null ? null : (
                      <Chip className="shrink-0">
                        {row.recipe.step}/{row.recipe.total}
                      </Chip>
                    )}
                    {runOutcomeChip(row)}
                  </div>
                  <QueueRowInstantMeta value={row.when} summary={row.hint} />
                </QueueRow>
              </ActionsContextMenu>
            );
          })}
        </QueueDayGroup>
      ))}
    </div>
  );
}
