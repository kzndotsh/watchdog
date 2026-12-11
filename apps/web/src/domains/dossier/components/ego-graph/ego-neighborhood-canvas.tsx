import { useNavigate } from "@tanstack/react-router";

import { cn } from "@/lib/utils";
import { useWorkCase } from "@/shared/hooks/use-route-case";
import type { AppAction } from "@/shared/lib/app-action";
import { GraphCanvas } from "@/shared/ui/graph/graph-canvas";
import { GRAPH_CANVAS_FIT_PADDING } from "@/shared/ui/graph/graph-layout";
import type { GraphEdge, GraphNode } from "@/shared/ui/graph/types";
import { predicateLabel } from "@/shared/ui/vocab";

import {
  edgesToEgoFlow,
  type EgoEdge,
  type EgoEntityRef,
} from "./edges-to-flow";

type EgoNeighborhoodCanvasProps = {
  center: EgoEntityRef;
  /** The ego graph's capped read (`graph.ego`): at most `GRAPH_EGO_EDGE_MAX` Connections. */
  edges: readonly EgoEdge[];
  className?: string;
  shouldFillHeight?: boolean;
  onEditEdge?: (edgeId: string) => void;
};

export function EgoNeighborhoodCanvas({
  center,
  edges,
  className,
  shouldFillHeight = false,
  onEditEdge,
}: EgoNeighborhoodCanvasProps) {
  const navigate = useNavigate();
  const { slug: caseSlug } = useWorkCase();

  const flow = edgesToEgoFlow({ center, edges });

  const getNodeActions = (node: GraphNode): readonly AppAction[] => {
    if (node.id === center.id) return [];

    const connections = flow.edges.flatMap((edge) => {
      if (edge.source !== node.id && edge.target !== node.id) {
        return [];
      }
      return [
        {
          edgeId: edge.data?.edgeId ?? edge.id,
          label: predicateLabel(edge.data?.predicate ?? "", "out"),
        },
      ];
    });

    const target: AppAction[] = [
      {
        id: "ego-open",
        label: "Open dossier",
        group: "target",
        run: () => {
          void navigate({
            to: "/cases/$caseSlug/entities/$entitySlug",
            params: { caseSlug, entitySlug: node.data.slug },
            search: { tab: "connections" },
          });
        },
      },
    ];

    if (onEditEdge) {
      for (const connection of connections) {
        target.push({
          id: `ego-edit-${connection.edgeId}`,
          label:
            connections.length === 1
              ? "Edit connection…"
              : `Edit: ${connection.label}`,
          group: "target",
          run: () => {
            onEditEdge(connection.edgeId);
          },
        });
      }
    }

    return target;
  };

  const handleNodeClick = (_event: React.MouseEvent, node: GraphNode) => {
    if (node.id === center.id) {
      return;
    }
    void navigate({
      to: "/cases/$caseSlug/entities/$entitySlug",
      params: { caseSlug, entitySlug: node.data.slug },
      search: { tab: "connections" },
    });
  };

  const handleEdgeClick = (_event: React.MouseEvent, edge: GraphEdge) => {
    onEditEdge?.(edge.data?.edgeId ?? edge.id);
  };

  const shell = cn(
    "border-border relative overflow-hidden rounded-lg border",
    shouldFillHeight ? "min-h-64 flex-1" : "h-[min(38vh,19rem)] min-h-[17rem]",
    className
  );

  if (flow.nodes.length <= 1) {
    return (
      <div className={cn(shell, "flex items-center p-3")}>
        <p className="text-muted-foreground text-xs">
          No neighbors in the 1-hop graph yet.
        </p>
      </div>
    );
  }

  return (
    <div className={shell}>
      <GraphCanvas
        nodes={flow.nodes}
        edges={flow.edges}
        minZoom={0.3}
        fitPadding={shouldFillHeight ? GRAPH_CANVAS_FIT_PADDING : 0.32}
        onNodeClick={handleNodeClick}
        getNodeActions={getNodeActions}
        onEdgeClick={handleEdgeClick}
      />
    </div>
  );
}
