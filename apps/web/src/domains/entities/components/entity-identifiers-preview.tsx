import { identifierListView } from "@/domains/entities/identifiers/queries";
import { useList } from "@/shared/hooks/list/use-list";
import { FetchErrorAlert } from "@/shared/ui/feedback/fetch-error-alert";
import { IdentifierValueCopyControl } from "@/shared/ui/identifiers/identifier-cells";
import { ListFooter } from "@/shared/ui/list/list-footer";
import { LoadingRegion, TableBodySkeletonLayout } from "@/shared/ui/skeletons";
import {
  IDENTIFIER_STATUS_LABELS,
  IDENTIFIER_TYPE_LABELS,
} from "@watchdog/domain/schemas/shared";

const NO_SEARCH = {};

/** Type, value, then the row's copy control: the sub-table's columns, shared by its header. */
const ROW_GRID =
  "grid grid-cols-[6rem_minmax(0,1fr)_1.5rem] items-center gap-x-3 px-2";

function ignoreSearchChange() {
  // The preview has no toolbar: its view never changes.
}

type EntityIdentifiersPreviewProps = {
  readonly caseId: string;
  readonly entityId: string;
};

/**
 * An expanded Entities table row: the Entity's Identifiers as a small table under its name, a
 * page at a time, read only (editing is the Dossier's). A former Identifier says so beside its
 * value.
 */
export function EntityIdentifiersPreview({
  caseId,
  entityId,
}: EntityIdentifiersPreviewProps) {
  const list = useList(identifierListView, {
    scope: { caseId },
    fixed: { entityId },
    search: NO_SEARCH,
    onSearchChange: ignoreSearchChange,
  });
  if (list.status === "error") {
    return (
      <FetchErrorAlert
        error={list.error}
        onRetry={() => {
          list.retry();
        }}
      />
    );
  }
  if (list.status === "pending") {
    return (
      <LoadingRegion label="Loading identifiers">
        <TableBodySkeletonLayout rows={2} columns={2} />
      </LoadingRegion>
    );
  }
  if (list.rows.length === 0) {
    return (
      <p className="text-muted-foreground py-1 pl-11 text-xs">
        No identifiers.
      </p>
    );
  }
  return (
    // Indented so the type column starts under the Entity's name, past its chevron and icon.
    <div className="flex flex-col pl-9">
      {/* A failed Load more keeps the loaded values and says so above them. */}
      <FetchErrorAlert
        error={list.error}
        onRetry={() => {
          list.retry();
        }}
      />
      <div
        aria-hidden
        className={`${ROW_GRID} text-muted-foreground text-2xs h-6`}
      >
        <span>Type</span>
        <span>Value</span>
      </div>
      <ul aria-label="Identifiers" className="flex flex-col">
        {list.rows.map((row) => (
          <li
            key={row.id}
            className={`${ROW_GRID} group border-line-subtle h-7 border-t text-xs`}
          >
            <span className="text-fg-secondary truncate">
              {IDENTIFIER_TYPE_LABELS[row.type]}
            </span>
            <span className="flex min-w-0 items-baseline gap-2">
              <span className="min-w-0 truncate font-mono">
                {row.platform === ""
                  ? row.value
                  : `${row.platform}: ${row.value}`}
              </span>
              {row.status === "former" ? (
                <span className="text-muted-foreground text-2xs shrink-0">
                  {IDENTIFIER_STATUS_LABELS[row.status]}
                </span>
              ) : null}
            </span>
            <IdentifierValueCopyControl value={row.value} />
          </li>
        ))}
      </ul>
      {/* One page is the usual case: the count and Load more show only when there is more. */}
      {list.more.hasNextPage && !list.count.isAtCeiling ? (
        <ListFooter
          status={list.status}
          count={list.count}
          more={list.more}
          noun={list.def.noun}
        />
      ) : null}
      {/* The preview has no filters to narrow by, so the ceiling points at the Dossier. */}
      {list.count.isAtCeiling ? (
        <p className="text-muted-foreground px-2 py-1.5 text-xs">
          Showing the first {list.rows.length.toLocaleString()}. Open the Entity
          to see every Identifier.
        </p>
      ) : null}
    </div>
  );
}
