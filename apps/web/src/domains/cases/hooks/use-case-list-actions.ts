import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { Dispatch, SetStateAction } from "react";

import { invalidateAfterCaseSwitch } from "@/app/lib/query-invalidation";
import { useCaseDeletedToast } from "@/domains/cases/hooks/use-case-deleted-toast";
import { useSelectActiveCase } from "@/domains/cases/hooks/use-select-active-case";
import { notifyCasesChanged } from "@/domains/cases/lib/active-case";
import type { CaseRecord } from "@/domains/cases/types";
import { couldnt, errMessage } from "@/lib/utils";
import { toast } from "@/shared/ui/feedback/toast";

async function navigateToCase(
  navigate: ReturnType<typeof useNavigate>,
  caseRow: CaseRecord
) {
  await navigate({
    to: "/cases/$caseSlug",
    params: { caseSlug: caseRow.slug },
  });
}

async function handleCreateSuccessAsync(
  queryClient: ReturnType<typeof useQueryClient>,
  setSubmitError: Dispatch<SetStateAction<string | null>>
): Promise<void> {
  setSubmitError(null);
  toast.success("Case created");
  await invalidateAfterCaseSwitch(queryClient);
  notifyCasesChanged();
}

function buildCaseListActionHandlers(
  activeId: string,
  navigate: ReturnType<typeof useNavigate>,
  queryClient: ReturnType<typeof useQueryClient>,
  setSubmitError: Dispatch<SetStateAction<string | null>>,
  setCreateOpen: Dispatch<SetStateAction<boolean>>,
  setDeleteTarget: Dispatch<SetStateAction<CaseRecord | null>>,
  setSearch: Dispatch<SetStateAction<string>>,
  selectMutation: {
    mutate: (id: string) => void;
    mutateAsync: (id: string) => Promise<unknown>;
  },
  showDeletedToast: (deleted: CaseRecord) => void
) {
  return {
    selectCase: (id: string) => {
      setSubmitError(null);
      selectMutation.mutate(id);
    },
    openCase: async (caseRow: CaseRecord) => {
      setSubmitError(null);
      if (caseRow.id !== activeId) {
        // The switch hook already reported its failure; do not navigate past it.
        const switched = await selectMutation
          .mutateAsync(caseRow.id)
          .then(() => true)
          .catch(() => false);
        if (!switched) return;
      }
      try {
        await navigateToCase(navigate, caseRow);
      } catch (error) {
        setSubmitError(errMessage(error, `${couldnt("open", "Case")}.`));
      }
    },
    openCreate: () => {
      setSubmitError(null);
      setCreateOpen(true);
    },
    clearSearch: () => {
      setSearch("");
    },
    beginDeleteCase: (caseRow: CaseRecord) => {
      setSubmitError(null);
      setDeleteTarget(caseRow);
    },
    handleCreateSuccess: () => {
      void handleCreateSuccessAsync(queryClient, setSubmitError);
    },
    handleCreateError: (message: string) => {
      setSubmitError(message);
    },
    closeDeleteDialog: (isOpen: boolean) => {
      if (!isOpen) setDeleteTarget(null);
    },
    handleCaseDeleted: showDeletedToast,
  };
}

export function useCaseListActions(
  cases: CaseRecord[],
  activeId: string,
  setSubmitError: Dispatch<SetStateAction<string | null>>,
  setCreateOpen: Dispatch<SetStateAction<boolean>>,
  setDeleteTarget: Dispatch<SetStateAction<CaseRecord | null>>,
  setSearch: Dispatch<SetStateAction<string>>
) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const selectMutation = useSelectActiveCase({ cases });
  const showDeletedToast = useCaseDeletedToast();

  return {
    selecting: selectMutation.isPending,
    ...buildCaseListActionHandlers(
      activeId,
      navigate,
      queryClient,
      setSubmitError,
      setCreateOpen,
      setDeleteTarget,
      setSearch,
      selectMutation,
      showDeletedToast
    ),
  };
}
