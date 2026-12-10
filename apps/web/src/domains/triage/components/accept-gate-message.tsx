import { FormInlineWarning } from "@/shared/ui/fields/form-inline-message";
import { CONFIRMED_REQUIRES_EVIDENCE } from "@watchdog/domain/policy/confirmed-evidence";

export function AcceptGateMessage({
  isConfirmedWithoutBundle,
  shouldWarnZeroEvidence,
}: {
  isConfirmedWithoutBundle: boolean;
  shouldWarnZeroEvidence: boolean;
}) {
  return (
    <>
      {isConfirmedWithoutBundle ? (
        <FormInlineWarning>{CONFIRMED_REQUIRES_EVIDENCE}</FormInlineWarning>
      ) : null}
      {shouldWarnZeroEvidence ? (
        <p className="text-muted-foreground text-xs">
          No evidence selected — Accept will still apply, but cites will be
          empty unless Job evidence is attached.
        </p>
      ) : null}
    </>
  );
}
