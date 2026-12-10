import type { ReactNode } from "react";

import { Page, type PageDensity } from "@/shared/layout/page";
import { PageHeader } from "@/shared/layout/page-header";
import type { CountOnTrailId } from "@/shared/layout/page-trail";
import type { ListCountValue } from "@/shared/lib/list/list-types";
import { ListCount } from "@/shared/ui/list/list-count";

type ListScreenProps = {
  /** The total on the last crumb: the screen's list, or the count that stands for it. */
  readonly count: ListCountValue;
  readonly noun: { readonly one: string; readonly many: string };
  /** The crumb the count belongs to. */
  readonly countOn: CountOnTrailId;
  /** `split` when the body scrolls itself (a board); `default` scrolls the page. */
  readonly density?: PageDensity;
  /** Above the toolbar: a summary that also narrows the list (the Claims tier cards). */
  readonly lead?: ReactNode;
  /** The screen's `ListToolbar`. */
  readonly toolbar: ReactNode;
  /** Under the toolbar: a failed write, a truncation notice. Renders nothing when empty. */
  readonly notices?: ReactNode;
  /** The list body (`ListTable`, `ListBody`, a board), then the screen's dialogs. */
  readonly children: ReactNode;
};

/**
 * @canonical `ListScreen`: The page frame of a screen that is one declared list
 *
 * Every such screen reads top to bottom the same way, one `gap-3` apart:
 *
 *   trail and count  →  lead  →  toolbar  →  notices  →  body
 *
 * The screen fills the slots and owns no page chrome of its own, so the first control of every
 * list screen sits on one line and a notice never lands above the toolbar on one screen and
 * under it on the next. Queue + Detail screens (Collect, Triage) are not this: their count lives
 * on the Queue header.
 */
export function ListScreen({
  count,
  noun,
  countOn,
  density,
  lead,
  toolbar,
  notices,
  children,
}: ListScreenProps) {
  return (
    <Page density={density}>
      <PageHeader
        count={
          <ListCount
            count={count}
            noun={noun}
            variant="compact"
            isLive={false}
          />
        }
        countOn={countOn}
      />
      {lead}
      {toolbar}
      {notices}
      {children}
    </Page>
  );
}
