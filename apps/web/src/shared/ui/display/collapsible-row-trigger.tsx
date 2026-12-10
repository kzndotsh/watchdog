import type { ComponentProps } from "react";

import { CollapsibleTrigger } from "#ui/components/collapsible";
import { cn } from "@/lib/utils";

const TONE_CLASS = {
  /** A row in a list of rows (a Triage run, a patch op): the whole row washes on hover. */
  row: "hover:bg-hover",
  /** A group label inside a card: no wash, the label and chevron brighten instead. */
  quiet: "cursor-pointer",
} as const;

type CollapsibleRowTriggerProps = Omit<
  ComponentProps<typeof CollapsibleTrigger>,
  "className" | "nativeButton" | "render"
> & {
  tone?: keyof typeof TONE_CLASS;
};

/**
 * A full-width, non-button Collapsible trigger row: top-aligned content, focus ring, and a
 * hover wash (`row`) or none (`quiet`). Children that react to the open state use
 * `group-aria-expanded/row-trigger:`, and to hover `group-hover/row-trigger:`. The atom owns
 * its spacing, so domains don't restyle `CollapsibleTrigger` (`shadcn/no-restyle`).
 */
export function CollapsibleRowTrigger({
  tone = "row",
  ...props
}: CollapsibleRowTriggerProps) {
  return (
    <CollapsibleTrigger
      nativeButton={false}
      render={<div />}
      className={cn(
        "group/row-trigger focus-visible:ring-ring/50 px-inset flex w-full items-start gap-2 py-2.5 text-left outline-none focus-visible:ring-2",
        // A leading chevron is drawn inside its box: hang it so the drawn glyph sits on the inset line.
        "[&>svg:first-child]:-ml-0.5",
        TONE_CLASS[tone]
      )}
      {...props}
    />
  );
}
