import type {
  HTMLAttributes,
  KeyboardEvent,
  MouseEvent,
  ReactNode,
} from "react";

import { cn } from "@/lib/utils";

type QueueRowProps = {
  isSelected?: boolean;
  /** Left state bar in the running hue (live jobs). Selection is the neutral `--selected` overlay. */
  isLive?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
  children: ReactNode;
  className?: string;
} & Omit<HTMLAttributes<HTMLDivElement>, "children">;

// As tall as the title's line (text-sm), so a leading or trailing glyph centres on the title, not
// between the two lines and not a couple of pixels above it.
const TITLE_LINE_SLOT = "flex h-5 shrink-0 items-center self-start";

/**
 * Queue list row hit target — selected / hover / focus chrome.
 * Uses `role="option"` (not `<button>`) so nested controls (copy IdChip) stay valid.
 */
export function QueueRow({
  isSelected = false,
  isLive = false,
  leading,
  trailing,
  children,
  className,
  onClick,
  onKeyDown,
  ...props
}: QueueRowProps) {
  function handleActivate(event: MouseEvent<HTMLDivElement>) {
    onClick?.(event);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      event.currentTarget.click();
    }
  }

  return (
    <div
      role="option"
      aria-selected={isSelected}
      tabIndex={0}
      data-slot="queue-row"
      data-selected={isSelected || undefined}
      data-live={isLive || undefined}
      className={cn(
        "px-inset relative flex w-full min-w-0 cursor-pointer flex-nowrap items-start gap-2 py-1.5 text-left transition-colors duration-(--duration-fast)",
        "hover:bg-hover focus-visible:ring-ring/50 focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset",
        isSelected && "bg-selected hover:bg-selected",
        className
      )}
      onClick={handleActivate}
      onKeyDown={handleKeyDown}
      {...props}
    >
      {isLive ? (
        <span
          aria-hidden
          className="bg-status-running absolute top-1.5 bottom-1.5 left-0 w-0.5 rounded-full"
        />
      ) : null}
      {leading ? <span className={TITLE_LINE_SLOT}>{leading}</span> : null}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">{children}</span>
      {trailing ? <span className={TITLE_LINE_SLOT}>{trailing}</span> : null}
    </div>
  );
}
