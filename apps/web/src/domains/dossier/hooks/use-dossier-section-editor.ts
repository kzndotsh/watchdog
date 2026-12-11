import { useState } from "react";

export function useDossierSectionEditor(opts?: { onResetCreate?: () => void }) {
  const onResetCreate = opts?.onResetCreate;
  const [error, setError] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [edit, setEdit] = useState<{ id: string; version: number } | null>(
    null
  );

  const handleStartAdding = () => {
    setEdit(null);
    setIsAdding(true);
  };

  const handleStopAdding = () => {
    onResetCreate?.();
    setIsAdding(false);
  };

  const handleToggleAdding = () => {
    if (isAdding) {
      handleStopAdding();
      return;
    }
    handleStartAdding();
  };

  const handleOpenEdit = (id: string, version: number) => {
    onResetCreate?.();
    setIsAdding(false);
    setEdit({ id, version });
  };

  const handleCloseEdit = () => {
    setEdit(null);
  };

  const handleError = (message: string | null) => {
    setError(message);
  };

  const isEmpty = (rowCount: number) => rowCount === 0 && !isAdding;

  return {
    error,
    isAdding,
    editId: edit?.id ?? null,
    /**
     * The row's `version` when its editor opened, not when the list last refetched: a save sends
     * it as `expectedVersion`, so a change that landed while the form was open is a conflict.
     */
    editVersion: edit?.version ?? null,
    handleStartAdding,
    handleStopAdding,
    handleToggleAdding,
    handleOpenEdit,
    handleCloseEdit,
    handleError,
    isEmpty,
  };
}

export type DossierSectionEditor = ReturnType<typeof useDossierSectionEditor>;
