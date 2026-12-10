import { useQuery } from "@tanstack/react-query";

import { RowHistoryEntry } from "@/domains/dossier/components/row-history-entry";
import {
  graphHistoryListView,
  graphRowAttributionQuery,
} from "@/domains/entities/history/queries";
import { couldnt, errMessage } from "@/lib/utils";
import { useListFeed } from "@/shared/hooks/list/use-list-feed";
import { ActorMention } from "@/shared/ui/display/actor-mention";
import { InlineLoading } from "@/shared/ui/feedback/inline-loading";
import { Button } from "@/shared/ui/primitives/button";
import { RelativeTime } from "@/shared/ui/time/relative-time";
import {
  graphHistoryList,
  type GraphHistoryAttribution,
} from "@watchdog/domain/schemas/graph";
import type { GraphHistoryKind } from "@watchdog/domain/schemas/shared";

type AuthorLineProps = {
  verb: string;
  author: string | null;
  at: string;
};

function AuthorLine({ verb, author, at }: AuthorLineProps) {
  return (
    <p className="flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">{verb}</span>
      {author === null ? (
        <span className="text-muted-foreground">an unknown author</span>
      ) : (
        <ActorMention label={author} size="sm" />
      )}
      <RelativeTime value={at} className="text-xs" />
    </p>
  );
}

function Attribution({
  attribution,
}: {
  attribution: GraphHistoryAttribution;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <AuthorLine
        verb="Created by"
        author={attribution.createdBy}
        at={attribution.createdAt}
      />
      <AuthorLine
        verb="Last changed by"
        author={attribution.updatedBy}
        at={attribution.updatedAt}
      />
    </div>
  );
}

type RowHistoryPopupProps = {
  caseId: string;
  kind: GraphHistoryKind;
  rowId: string;
};

/**
 * The body of a row's history popover. It mounts only while the popover is
 * open, so a row that is never asked for its history reads nothing.
 */
export function RowHistoryPopup({ caseId, kind, rowId }: RowHistoryPopupProps) {
  const scope = { caseId, kind, rowId };
  const history = useListFeed(
    graphHistoryListView,
    scope,
    graphHistoryList.queryOf({})
  );
  const attributionQuery = useQuery(graphRowAttributionQuery(scope));
  const attribution = attributionQuery.data ?? null;
  const entries = history.data ?? [];

  return (
    <>
      {history.isError ? (
        <p role="alert" className="text-destructive text-xs">
          {errMessage(history.error, couldnt("load", "history"))}
        </p>
      ) : null}
      {attributionQuery.isError ? (
        <p role="alert" className="text-destructive text-xs">
          {errMessage(attributionQuery.error, couldnt("load", "authorship"))}
        </p>
      ) : null}
      {history.isPending ? <InlineLoading label="Loading…" /> : null}
      {attribution === null ? null : <Attribution attribution={attribution} />}
      {history.isSuccess && entries.length === 0 ? (
        <p className="text-muted-foreground text-xs">
          No recorded changes yet. History starts with the first edit.
        </p>
      ) : null}
      {entries.length > 0 ? (
        <ol className="flex max-h-64 flex-col gap-2 overflow-y-auto">
          {entries.map((entry) => (
            <RowHistoryEntry key={entry.id} entry={entry} />
          ))}
        </ol>
      ) : null}
      {history.hasNextPage ? (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          loading={history.isFetchingNextPage}
          onClick={() => {
            void history.fetchNextPage();
          }}
        >
          Show older
        </Button>
      ) : null}
    </>
  );
}
