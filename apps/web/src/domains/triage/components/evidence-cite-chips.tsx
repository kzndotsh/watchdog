import { PaperclipIcon } from "lucide-react";
import { useMemo } from "react";

import { cn } from "@/lib/utils";
import { Chip } from "@/shared/ui/display/chip";
import { WithTooltip } from "@/shared/ui/display/with-tooltip";
import {
  evidenceLabel,
  type EvidenceOption,
} from "@/shared/ui/intake/evidence-option";

type EvidenceCiteChipsProps = {
  options: readonly EvidenceOption[];
  ids: string[];
  className?: string;
  /** Swap the "Evidence" text label for an icon + tooltip in dense bands. */
  hasIcon?: boolean;
};

/**
 * Read-only Job/proposal cite chips.
 */
export function EvidenceCiteChips({
  options,
  ids,
  className,
  hasIcon = false,
}: EvidenceCiteChipsProps) {
  const byId = useMemo(() => {
    const map = new Map<string, EvidenceOption>();
    for (const row of options) map.set(row.id, row);
    return map;
  }, [options]);

  const rows = ids
    .map((id) => byId.get(id))
    .filter((row): row is EvidenceOption => row !== undefined);

  return (
    <div
      className={cn("flex min-w-0 flex-wrap items-center gap-1.5", className)}
    >
      {hasIcon ? (
        <WithTooltip content="Evidence" shouldWrapSpan className="inline-flex">
          <PaperclipIcon
            aria-hidden
            className="text-muted-foreground size-3.5 shrink-0"
          />
        </WithTooltip>
      ) : (
        <span className="text-muted-foreground text-xs">Evidence</span>
      )}
      {rows.map((row) => (
        <Chip
          key={row.id}
          size="sm"
          className="max-w-[12rem] truncate"
          title={evidenceLabel(row)}
        >
          {evidenceLabel(row)}
          <span className="text-muted-foreground">· Job</span>
        </Chip>
      ))}
    </div>
  );
}
