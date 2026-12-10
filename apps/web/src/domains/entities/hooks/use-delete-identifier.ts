import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { invalidateAfterEntityChanged } from "@/app/lib/query-invalidation";
import { entityChangedOpts } from "@/domains/entities/lib/entity-invalidation-opts";
import { orpc } from "@/lib/orpc-client";
import { couldnt, errMessage } from "@/lib/utils";
import { toast } from "@/shared/ui/feedback/toast";

export type DeleteIdentifierTarget = {
  id: string;
  type: string;
  value: string;
  entityId: string;
  entitySlug?: string;
};

export type DeleteIdentifierVariables = {
  caseId: string;
  target: DeleteIdentifierTarget;
};

/** Delete an Identifier, then settle its Entity caches; the dialog owns open state and copy. */
export function useDeleteIdentifier({
  onOpenChange,
  onDeleted,
}: {
  onOpenChange: (open: boolean) => void;
  onDeleted?: (deleted: DeleteIdentifierTarget) => void;
}) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const deleteMutation = useMutation({
    // Case and target travel as the mutation variables: hook props follow re-renders (an
    // Active Case switch), and a pending deletion must settle the Case it was started for.
    mutationFn: async ({ caseId, target }: DeleteIdentifierVariables) =>
      orpc.identifiers.delete.call({ caseId, identifierId: target.id }),
    onSuccess: async (_data, { caseId, target }) => {
      setError(null);
      onOpenChange(false);
      await invalidateAfterEntityChanged(
        queryClient,
        caseId,
        entityChangedOpts(
          queryClient,
          caseId,
          target.entityId,
          target.entitySlug
        )
      );
      toast.success("Identifier deleted");
      onDeleted?.(target);
    },
    onError: (caughtError) => {
      setError(errMessage(caughtError, couldnt("delete", "identifier")));
    },
  });

  return { deleteMutation, error, setError };
}
