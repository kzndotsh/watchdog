import { useRef } from "react";

import {
  categoryFilterOptions,
  matchCaps,
  type PasteDetectResult,
} from "@/domains/jobs/lib/cap-match";
import { capPickList } from "@/domains/jobs/lib/cap-pick-list";
import type { CapListItem } from "@/domains/jobs/types";
import {
  useBoundedList,
  useLocalListSearch,
} from "@/shared/hooks/list/use-bounded-list";
import { opsOf } from "@watchdog/domain/schemas/shared";

/**
 * The Cap run form's filters: the picker's bounded list (`capPickList`), held in the form's
 * state, over the catalog the form already has. `visibleCaps` is what the form's Cap select
 * shows: the Caps that pass the filters and take the pasted input, plus the Cap of a re-run
 * (`prefillCapId`), which stays selectable even when its input reads as another kind.
 */
export function useCapRunFilters(
  caps: readonly CapListItem[],
  {
    paste,
    prefillCapId,
  }: {
    paste: PasteDetectResult | null;
    prefillCapId: string | undefined;
  }
) {
  const [search, onSearchChange] = useLocalListSearch<typeof capPickList>({});
  const query = opsOf(capPickList).queryOf(search);
  const categoryOptions = categoryFilterOptions(caps);
  const matched = matchCaps(caps, {
    kinds: query.filters.kind,
    categories: query.filters.category,
    intents: query.filters.intent,
    isKeyOnlyNeeded: query.filters.needsKey,
    paste,
  });
  // The prefilled Cap stays visible, pinned first, even when the filters hide it.
  const pinned =
    prefillCapId === undefined || matched.some((cap) => cap.id === prefillCapId)
      ? undefined
      : caps.find((cap) => cap.id === prefillCapId);
  const visibleCaps = pinned === undefined ? matched : [pinned, ...matched];

  const list = useBoundedList(capPickList, {
    rows: visibleCaps,
    getId: (cap) => cap.id,
    totalRows: caps.length,
    search,
    onSearchChange,
  });
  const sources = {
    category: { kind: "tags" as const, options: categoryOptions },
  };
  const filtersButtonRef = useRef<HTMLButtonElement>(null);
  return { list, sources, filtersButtonRef, visibleCaps };
}
