import { PlusIcon } from "lucide-react";

import { TableCell, TableRow } from "#ui/components/table";
import { Button } from "@/shared/ui/primitives/button";

type DataTableAddRowProps = {
  colSpan: number;
  label: string;
  onClick: () => void;
  /** Pointer enter or focus: warm what the click opens. */
  onIntent?: () => void;
};

export function DataTableAddRow({
  colSpan,
  label,
  onClick,
  onIntent,
}: DataTableAddRowProps) {
  return (
    // Pinned to the bottom of a scrolling table so adding never needs a scroll to the end.
    <TableRow
      data-slot="data-table-add-row"
      className="bg-background sticky bottom-0 z-10 border-dashed"
    >
      <TableCell colSpan={colSpan}>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:text-foreground -ml-3 gap-1.5 text-xs"
          onClick={onClick}
          onPointerEnter={onIntent}
          onFocus={onIntent}
        >
          <PlusIcon className="size-3.5 -translate-y-px" />
          {label}
        </Button>
      </TableCell>
    </TableRow>
  );
}
