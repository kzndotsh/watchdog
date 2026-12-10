import type { ListedApiKey } from "@better-auth-ui/core/plugins/api-key";
import { useAuthPlugin } from "@better-auth-ui/react";
import { useDeleteApiKey } from "@better-auth-ui/react/plugins/api-key";
import { Key } from "lucide-react";
import { useState } from "react";

import { authClient } from "@/auth/client";
import { apiKeyPlugin } from "@/auth/plugins/api-key";
import { couldnt, errMessage, firstNonEmpty } from "@/lib/utils";
import { DestructiveConfirmDialog } from "@/shared/ui/feedback/destructive-confirm-dialog";

export interface DeleteApiKeyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  apiKey: ListedApiKey;
  /** Scope the delete payload to an organization (sets `configId`). */
  organizationId?: string;
}

export function DeleteApiKeyDialog({
  open,
  onOpenChange,
  apiKey,
  organizationId,
}: DeleteApiKeyDialogProps) {
  const { localization: apiKeyLocalization } = useAuthPlugin(apiKeyPlugin);
  const [error, setError] = useState<string | null>(null);

  const { mutate: deleteApiKey, isPending: isDeleting } = useDeleteApiKey(
    authClient,
    {
      onSuccess: () => {
        setError(null);
        onOpenChange(false);
      },
      onError: (err: unknown) => {
        setError(errMessage(err, couldnt("delete", "API key")));
      },
    }
  );

  const phrase =
    firstNonEmpty(apiKey.name?.trim(), apiKey.start, apiKey.id) ?? apiKey.id;

  return (
    <DestructiveConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setError(null);
        onOpenChange(next);
      }}
      title={apiKeyLocalization.deleteApiKey}
      description={apiKeyLocalization.deleteApiKeyWarning}
      confirmLabel={apiKeyLocalization.deleteApiKey}
      verificationPhrase={phrase}
      verificationLabel="Type the API key name"
      irreversibility="Revoking this API key cannot be undone."
      media={<Key />}
      isLoading={isDeleting}
      error={error}
      onConfirm={() => {
        deleteApiKey({
          keyId: apiKey.id,
          ...(organizationId ? { configId: "organization" } : {}),
        });
      }}
    />
  );
}
