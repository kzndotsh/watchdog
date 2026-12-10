import { copyText } from "@/shared/hooks/use-copy-text";
import type { AppAction } from "@/shared/lib/app-action";
import { TOAST_COPIED, TOAST_COULDNT_COPY } from "@/shared/lib/toast-copy";

const COPY_TOASTS = { success: TOAST_COPIED, failure: TOAST_COULDNT_COPY };

/**
 * A Queue row's context menu: copy the record's id (what `wd` and agents take) and a link that
 * opens the Queue with the row selected.
 *
 * @canonical `queueRowCopyActions`: Copy ID and Copy link actions for a Queue row's context menu
 */
export function queueRowCopyActions(input: {
  readonly id: string;
  /** The search param the screen selects by (`id`, `proposalId`). */
  readonly param: string;
}): AppAction[] {
  return [
    {
      id: "queue-row-copy-id",
      label: "Copy ID",
      group: "target",
      run: () => {
        void copyText(input.id, COPY_TOASTS);
      },
    },
    {
      id: "queue-row-copy-link",
      label: "Copy link",
      group: "target",
      run: () => {
        const url = new URL(window.location.href);
        // The rest of the search stays: a hidden Collect row only resolves with `hidden` set.
        url.searchParams.set(input.param, input.id);
        url.hash = "";
        void copyText(url.toString(), COPY_TOASTS);
      },
    },
  ];
}
