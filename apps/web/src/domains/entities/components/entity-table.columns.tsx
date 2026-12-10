/* oxlint-disable react/only-export-components -- column factory for EntityTable */
import type {
  CellContext,
  ColumnDef,
  HeaderContext,
} from "@tanstack/react-table";
import { ChevronRightIcon } from "lucide-react";

import { EntityConnectionsCell } from "@/domains/entities/components/entity-connections-cell";
import { warmEntityIdentifiersPreview } from "@/domains/entities/components/entity-identifiers-preview-load";
import type {
  CreateEntityConnectionInput,
  UpdateEntityConnectionInput,
} from "@/domains/entities/lib/edge-write";
import { entityRowActions } from "@/domains/entities/lib/entity-row-actions";
import type { EntityListItem, EntityRecord } from "@/domains/entities/types";
import { cn } from "@/lib/utils";
import { RowActionsMenu } from "@/shared/ui/actions/row-actions-menu";
import {
  DataTableColumnHeader,
  EditableSelectCell,
  EditableTextCell,
} from "@/shared/ui/data-table";
import type { ServerTableFeatures } from "@/shared/ui/data-table/server-table-features";
import { createTableActionsContext } from "@/shared/ui/data-table/table-actions-context";
import { WithTooltip } from "@/shared/ui/display/with-tooltip";
import { NotesIconCell } from "@/shared/ui/identifiers/notes-icon-cell";
import { Button } from "@/shared/ui/primitives/button";
import {
  formatFullLocalDateTime,
  formatRelativeTime,
} from "@/shared/ui/time/relative-time.lib";
import { ENTITY_KIND_OPTIONS, EntityKindGlyph } from "@/shared/ui/vocab";
import {
  entityDisplayLabel,
  trimmedEntityKindSchema,
  type EntityKind,
} from "@watchdog/domain/schemas/shared";

/**
 * The Entity an inline edit targets: its id and the `version` the table rendered it at, which the
 * write sends as `expectedVersion` (a row that changed meanwhile is a stale-edit conflict).
 */
export type EntityEditTarget = Pick<EntityRecord, "id" | "version">;

export type EntityTableActions = {
  updateKind: (target: EntityEditTarget, kind: EntityKind) => void;
  updateSummary: (target: EntityEditTarget, summary: string) => void;
  updateNotes: (target: EntityEditTarget, notes: string) => Promise<void>;
  /** The Case whose Entities a Connection's peer picker searches. */
  caseId: string;
  createConnection: (
    centerId: string,
    input: CreateEntityConnectionInput
  ) => Promise<void>;
  updateConnection: (
    centerId: string,
    input: UpdateEntityConnectionInput
  ) => Promise<void>;
  deleteConnection: (centerId: string, edgeId: string) => Promise<void>;
  onOpenEntity: (entity: EntityRecord) => void;
  onCopyEntityLink: (entity: EntityRecord) => void;
  onCopyEntityMarkdown: (entity: EntityRecord) => void;
  onDeleteEntity: (entity: EntityRecord) => void;
  /** Rows showing their Identifiers by type under them. */
  expandedIds: ReadonlySet<string>;
  toggleExpanded: (entityId: string) => void;
};

export const {
  Provider: EntityTableActionsProvider,
  useActions: useEntityTableActions,
} = createTableActionsContext<EntityTableActions>("EntityTableActions");

function nameColumnHeader({
  column,
}: HeaderContext<ServerTableFeatures, EntityListItem>) {
  return <DataTableColumnHeader column={column} title="Name" />;
}

function kindColumnHeader({
  column,
}: HeaderContext<ServerTableFeatures, EntityListItem>) {
  return <DataTableColumnHeader column={column} title="Kind" />;
}

function summaryColumnHeader({
  column,
}: HeaderContext<ServerTableFeatures, EntityListItem>) {
  return <DataTableColumnHeader column={column} title="Summary" />;
}

function connectionsColumnHeader({
  column,
}: HeaderContext<ServerTableFeatures, EntityListItem>) {
  return <DataTableColumnHeader column={column} title="Connections" />;
}

function createdColumnHeader({
  column,
}: HeaderContext<ServerTableFeatures, EntityListItem>) {
  return <DataTableColumnHeader column={column} title="Created" />;
}

function updatedColumnHeader({
  column,
}: HeaderContext<ServerTableFeatures, EntityListItem>) {
  return <DataTableColumnHeader column={column} title="Updated" />;
}

function notesColumnHeader({
  column,
}: HeaderContext<ServerTableFeatures, EntityListItem>) {
  return (
    <DataTableColumnHeader
      column={column}
      title="Notes"
      className="flex w-full justify-center"
    />
  );
}

function NameCell(ctx: CellContext<ServerTableFeatures, EntityListItem>) {
  const meta = useEntityTableActions();
  const row = ctx.row.original;
  const label = entityDisplayLabel(row);
  const isExpanded = meta.expandedIds.has(row.id);
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        data-disclosure
        // The chevron, not the button's box, sits on the column's text line under "Name".
        className="-ml-2"
        aria-expanded={isExpanded}
        aria-label={`${isExpanded ? "Hide" : "Show"} identifiers of ${label}`}
        onPointerEnter={warmEntityIdentifiersPreview}
        onFocus={warmEntityIdentifiersPreview}
        onClick={() => {
          meta.toggleExpanded(row.id);
        }}
      >
        <ChevronRightIcon
          className={cn("transition-transform", isExpanded && "rotate-90")}
          aria-hidden
        />
      </Button>
      <EntityKindGlyph kind={row.kind} />
      <span className="block min-w-0 truncate text-sm">{label}</span>
    </div>
  );
}

function KindCell(ctx: CellContext<ServerTableFeatures, EntityListItem>) {
  const meta = useEntityTableActions();
  const row = ctx.row.original;
  return (
    <EditableSelectCell
      value={row.kind}
      options={ENTITY_KIND_OPTIONS}
      aria-label="Entity kind"
      onCommit={(next) => {
        const kind = trimmedEntityKindSchema.parse(next);
        if (kind === row.kind) return;
        meta.updateKind(row, kind);
      }}
    />
  );
}

function ConnectionsCell(
  ctx: CellContext<ServerTableFeatures, EntityListItem>
) {
  const meta = useEntityTableActions();
  const row = ctx.row.original;
  return (
    <EntityConnectionsCell
      entity={row}
      caseId={meta.caseId}
      onCreate={async (input) => meta.createConnection(row.id, input)}
      onUpdate={async (input) => meta.updateConnection(row.id, input)}
      onDelete={async (edgeId) => meta.deleteConnection(row.id, edgeId)}
    />
  );
}

function SummaryCell(ctx: CellContext<ServerTableFeatures, EntityListItem>) {
  const meta = useEntityTableActions();
  const row = ctx.row.original;
  return (
    <EditableTextCell
      value={row.summary ?? ""}
      placeholder="Summary…"
      aria-label="Summary"
      onCommit={(next) => {
        const trimmed = next.trim();
        const current = (row.summary ?? "").trim();
        if (trimmed === current) return;
        meta.updateSummary(row, trimmed);
      }}
    />
  );
}

function NotesCell(ctx: CellContext<ServerTableFeatures, EntityListItem>) {
  const meta = useEntityTableActions();
  const row = ctx.row.original;
  return (
    <NotesIconCell
      id={row.id}
      notes={row.notes}
      version={row.version}
      editorAriaLabel="Entity notes"
      saveNotes={async (entityId, notes, version) =>
        meta.updateNotes({ id: entityId, version }, notes)
      }
    />
  );
}

function renderCreatedAtCell(
  ctx: CellContext<ServerTableFeatures, EntityListItem>
) {
  const { createdAt } = ctx.row.original;
  return (
    <WithTooltip shouldWrapSpan content={formatFullLocalDateTime(createdAt)}>
      <time
        dateTime={createdAt}
        className="text-muted-foreground text-2xs cursor-default font-mono whitespace-nowrap tabular-nums"
      >
        <span suppressHydrationWarning>{formatRelativeTime(createdAt)}</span>
      </time>
    </WithTooltip>
  );
}

function renderUpdatedAtCell(
  ctx: CellContext<ServerTableFeatures, EntityListItem>
) {
  const { updatedAt, createdAt } = ctx.row.original;
  if (!updatedAt) {
    return <span className="text-muted-foreground text-2xs font-mono">—</span>;
  }

  return (
    <WithTooltip
      shouldWrapSpan
      content={
        <div className="flex flex-col gap-0.5 text-left">
          <span>Updated {formatFullLocalDateTime(updatedAt)}</span>
          <span>Created {formatFullLocalDateTime(createdAt)}</span>
        </div>
      }
    >
      <time
        dateTime={updatedAt}
        className="text-muted-foreground text-2xs cursor-default font-mono whitespace-nowrap tabular-nums"
      >
        <span suppressHydrationWarning>{formatRelativeTime(updatedAt)}</span>
      </time>
    </WithTooltip>
  );
}

function ActionsCell(ctx: CellContext<ServerTableFeatures, EntityListItem>) {
  const meta = useEntityTableActions();
  const row = ctx.row.original;
  return (
    <div className="flex justify-end">
      <RowActionsMenu
        label={`Actions for ${entityDisplayLabel(row)}`}
        actions={entityRowActions(row, meta)}
      />
    </div>
  );
}

export const entityTableColumns: ColumnDef<
  ServerTableFeatures,
  EntityListItem
>[] = [
  {
    id: "name",
    accessorFn: (row) => entityDisplayLabel(row),
    header: nameColumnHeader,
    cell: NameCell,
    meta: { label: "Name" },
    enableHiding: false,
    // The name is the row's identity and shares its cell with the expand toggle and kind glyph.
    size: 240,
    minSize: 160,
  },
  {
    accessorKey: "kind",
    header: kindColumnHeader,
    cell: KindCell,
    meta: { label: "Kind" },
    size: 100,
    minSize: 90,
  },
  {
    accessorKey: "summary",
    header: summaryColumnHeader,
    cell: SummaryCell,
    meta: { label: "Summary" },
    size: 280,
  },
  {
    id: "connections",
    header: connectionsColumnHeader,
    cell: ConnectionsCell,
    enableSorting: false,
    meta: { label: "Connections" },
    size: 200,
    minSize: 200,
  },
  {
    accessorKey: "notes",
    header: notesColumnHeader,
    cell: NotesCell,
    enableSorting: false,
    meta: { label: "Notes" },
    size: 52,
    minSize: 48,
  },
  {
    accessorKey: "createdAt",
    header: createdColumnHeader,
    cell: renderCreatedAtCell,
    meta: { label: "Created" },
    size: 100,
    minSize: 90,
  },
  {
    accessorKey: "updatedAt",
    header: updatedColumnHeader,
    cell: renderUpdatedAtCell,
    meta: { label: "Updated" },
    size: 100,
    minSize: 90,
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ActionsCell,
    enableSorting: false,
    enableHiding: false,
    meta: { label: "Actions" },
    size: 48,
    minSize: 48,
  },
];
