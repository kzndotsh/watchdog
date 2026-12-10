import type { ComponentProps, ReactNode } from "react";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "#ui/components/tooltip";
import { cn } from "@/lib/utils";
import { formatFullLocalDateTime } from "@/shared/ui/time/relative-time.lib";

type TooltipSide = ComponentProps<typeof TooltipContent>["side"];

type TimestampProps = {
  /** ISO-8601 instant. */
  value: string | null | undefined;
  /** Visible label (relative / clock / short date). */
  children: ReactNode;
  className?: string;
  side?: TooltipSide;
};

function isValidIso(value: string | null | undefined): value is string {
  if (!value) return false;
  const d = new Date(value);
  return !Number.isNaN(d.getTime());
}

/**
 * Shows a compact timestamp; hover reveals full local date/time (with zone).
 */
export function Timestamp({
  value,
  children,
  className,
  side = "top",
}: TimestampProps) {
  if (!isValidIso(value)) {
    return <span className={cn("font-light", className)}>{children}</span>;
  }

  const local = formatFullLocalDateTime(value);

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <time
            dateTime={value}
            className={cn("cursor-default font-light tabular-nums", className)}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side={side}>{local}</TooltipContent>
    </Tooltip>
  );
}
