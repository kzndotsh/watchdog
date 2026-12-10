import type { ReactNode } from "react";

import type { ListHandle } from "@/shared/lib/list/list-types";
import { ListBody } from "@/shared/ui/list/list-body";
import { ListCount } from "@/shared/ui/list/list-count";
import { QueueHeader } from "@/shared/ui/queue/queue-header";
import { QueueShell } from "@/shared/ui/queue/queue-shell";
import type { AnyListDef, FilterKey } from "@watchdog/domain/schemas/shared";

type ListQueueProps<D extends AnyListDef, Item, K extends FilterKey<D>> = {
  readonly list: ListHandle<D, Item, K>;
  /** The Queue header's title ("Queue", "Items"). */
  readonly label: string;
  readonly "aria-label": string;
  /** The queue's skeleton rows. */
  readonly skeleton: ReactNode;
  /** The screen's add action for "No <noun> yet". */
  readonly blankSlateAction?: ReactNode;
  readonly children: (rows: readonly Item[]) => ReactNode;
};

/**
 * @canonical `ListQueue`: The Queue column of a Queue + Detail screen
 *
 * The Queue column of a Queue + Detail screen whose rows are a declared list: the header with
 * the list's count, then the body's states and footer, in one scroll with queue keyboard flow.
 * The column clips while the skeleton stands in, so a loading queue never shows a scrollbar.
 */
export function ListQueue<D extends AnyListDef, Item, K extends FilterKey<D>>({
  list,
  label,
  "aria-label": ariaLabel,
  skeleton,
  blankSlateAction,
  children,
}: ListQueueProps<D, Item, K>) {
  return (
    <QueueShell
      aria-label={ariaLabel}
      isScrollable={list.status !== "pending"}
      header={
        <QueueHeader
          label={label}
          count={
            <ListCount
              count={list.count}
              noun={list.def.noun}
              variant="compact"
              isLive={false}
            />
          }
        />
      }
    >
      <ListBody
        list={list}
        skeleton={skeleton}
        blankSlateAction={blankSlateAction}
        hasFooterInset
      >
        {children}
      </ListBody>
    </QueueShell>
  );
}
