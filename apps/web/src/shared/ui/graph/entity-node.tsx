import { cn } from "@/lib/utils";
import type { AppAction } from "@/shared/lib/app-action";
import { RowActionsMenu } from "@/shared/ui/actions/row-actions-menu";
import { EYEBROW_CLASS } from "@/shared/ui/display/eyebrow";
import { ENTITY_NODE_SHELL_CLASS } from "@/shared/ui/graph/entity-node-chrome";
import { kindBorder } from "@/shared/ui/graph/graph-styles";
import type { EntityNodeData } from "@/shared/ui/graph/types";
import { KindBadge } from "@/shared/ui/vocab";

type EntityNodeProps = {
  data: EntityNodeData;
  selected?: boolean;
  actions?: readonly AppAction[];
};

export function EntityNode({
  data,
  selected = false,
  actions,
}: EntityNodeProps) {
  const border = kindBorder(data.kind);

  return (
    <div
      className={cn(ENTITY_NODE_SHELL_CLASS, selected && "ring-ring ring-1")}
      style={{ borderColor: data.isCenter ? "var(--line-strong)" : border }}
    >
      <div className="flex items-start justify-between gap-1">
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm leading-snug">{data.label}</div>
          <div className="mt-1 flex flex-wrap items-center gap-1">
            <KindBadge kind={data.kind} className={EYEBROW_CLASS} />
          </div>
        </div>
        {actions && actions.length > 0 ? (
          <RowActionsMenu
            label="Node actions"
            actions={actions}
            className="opacity-100"
          />
        ) : null}
      </div>
    </div>
  );
}
