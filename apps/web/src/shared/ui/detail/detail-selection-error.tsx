import { FetchErrorAlert } from "@/shared/ui/feedback/fetch-error-alert";
import { Button } from "@/shared/ui/primitives/button";

type DetailSelectionErrorProps = {
  /** Why the row named in the URL could not be loaded; null renders nothing. */
  readonly error: string | null;
  readonly onRetry: () => void;
  /** Drops the selection from the URL so the Queue picks its first row. */
  readonly onClear: () => void;
};

/**
 * @canonical `DetailSelectionError`: The Detail pane's notice when the URL's selected row fails to load
 *
 * Top of the Detail pane when the URL names a row that failed to load: the alert with Retry,
 * and a way out that does not need the Queue.
 */
export function DetailSelectionError({
  error,
  onRetry,
  onClear,
}: DetailSelectionErrorProps) {
  if (error === null) return null;
  return (
    <div className="p-inset flex flex-col items-start gap-2">
      <FetchErrorAlert error={error} onRetry={onRetry} />
      <Button type="button" size="sm" variant="ghost" onClick={onClear}>
        Clear selection
      </Button>
    </div>
  );
}
