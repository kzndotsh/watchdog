import type { ReactNode } from "react";

import { Card, CardContent, CardFooter } from "#ui/components/card";
import { cn } from "@/lib/utils";

type FormSectionTone = "default" | "error" | "warning";

/** Fieldset / list card surface — a neutral surface step with a control-edge ring (Settings, Cases, …). */
export const CARD_SURFACE = "bg-surface ring-line";

type FormSectionProps = {
  /** Omit when the surrounding page already shows this section's heading. */
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  footerStatus?: ReactNode;
  tone?: FormSectionTone;
  className?: string;
  contentClassName?: string;
};

/**
 * Settings fieldset-card chrome: title, optional subtitle, body, footer.
 * Presentational only — no I/O. Do not confuse with FieldSet (a11y grouping).
 */
export function FormSection({
  title,
  description,
  children,
  footer,
  footerStatus,
  tone = "default",
  className,
  contentClassName,
}: FormSectionProps) {
  return (
    <section
      data-slot="form-section"
      data-tone={tone}
      className={cn("space-y-3", className)}
    >
      {title || description ? (
        <div className="space-y-1">
          {title ? (
            <h2 className="text-foreground text-sm font-semibold">{title}</h2>
          ) : null}
          {description ? (
            <p className="text-muted-foreground text-xs">{description}</p>
          ) : null}
        </div>
      ) : null}

      <Card
        className={cn(
          CARD_SURFACE,
          tone === "error" && "bg-negative-subtle ring-negative-line",
          tone === "warning" && "bg-attention-subtle ring-attention-line"
        )}
      >
        <CardContent className={cn("flex flex-col gap-6", contentClassName)}>
          {children}
        </CardContent>

        {footer || footerStatus ? (
          <CardFooter className="border-line-subtle justify-between gap-3">
            <div className="text-muted-foreground min-w-0 text-xs">
              {footerStatus}
            </div>
            {footer ? (
              <div className="ml-auto flex shrink-0 items-center gap-2">
                {footer}
              </div>
            ) : null}
          </CardFooter>
        ) : null}
      </Card>
    </section>
  );
}
