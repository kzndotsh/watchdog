import type { ReactNode } from "react";

import { stackPendingFallback } from "@/shared/ui/feedback/stack-pending-fallback";

export { stackPendingFallback };

type ActiveTabBodyProps = {
  isActive: boolean;
  isPending?: boolean;
  pendingSections?: number;
  children: ReactNode;
};

/**
 * Gate for stack / Detail tab panels: inactive → null; pending → skeleton;
 * else children. Prefer conditional unmount over React Activity for heavy
 * canvases (ego-graph, task board).
 */
export function ActiveTabBody({
  isActive,
  isPending = false,
  pendingSections,
  children,
}: ActiveTabBodyProps): ReactNode {
  if (!isActive) return null;
  if (isPending) {
    return stackPendingFallback(pendingSections);
  }
  return children;
}
