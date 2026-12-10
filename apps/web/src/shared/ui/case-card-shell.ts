/** Case grid card min height — shared with skeletons + layout ghost slots. */
export const CASE_CARD_MIN_HEIGHT_CLASS = "min-h-36";

/** Case list card — border on page background (dashboard metric tiles). */
export const CASE_CARD_SHELL_CLASS =
  "border-border text-foreground rounded-md border transition-colors hover:bg-hover";

/** Active case emphasis — strong neutral border, neutral selected fill (kept on hover). */
export const CASE_CARD_ACTIVE_CLASS =
  "border-line-strong bg-selected hover:bg-selected";

/** Dashed create slot — matches task board add-card CTA. */
export const CASE_CREATE_SHELL_CLASS =
  "border-border text-muted-foreground hover:text-foreground hover:border-line-strong hover:bg-hover flex flex-col items-center justify-center gap-2 rounded-md border border-dashed transition-colors focus-visible:border-ring focus-visible:ring-ring/40 focus-visible:ring-2 focus-visible:outline-none";
