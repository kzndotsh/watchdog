import { cn } from "@/lib/utils";
import { CHIP_SIZE_CLASS } from "@/shared/ui/display/chip";

export const EVIDENCE_PICKER_TRIGGER_CLASS = cn(
  CHIP_SIZE_CLASS.sm,
  "text-muted-foreground hover:text-foreground hover:bg-hover border-line-subtle focus-visible:ring-ring/50 inline-flex cursor-pointer items-center bg-transparent transition-colors outline-none focus-visible:ring-2"
);
