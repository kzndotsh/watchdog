import type { ReactNode } from "react";

import { TableRow } from "#ui/components/table";

export function DataTableComposerRow({ children }: { children: ReactNode }) {
  return (
    <TableRow className="bg-surface hover:bg-hover border-dashed">
      {children}
    </TableRow>
  );
}
