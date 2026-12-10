import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";

import { invalidateAfterEvidenceMutation } from "@/app/lib/query-invalidation";
import { uploadFileEvidence } from "@/domains/intake/lib/upload-file";
import type { EvidenceRecord } from "@/domains/intake/types";
import { orpc } from "@/lib/orpc-client";
import { couldnt, errMessage } from "@/lib/utils";
import {
  TOAST_UPLOAD_FAILED,
  TOAST_UPLOAD_LOADING,
} from "@/shared/lib/toast-copy";
import { toast } from "@/shared/ui/feedback/toast";
import {
  dumpPasteInputSchema,
  dumpUrlInputSchema,
} from "@watchdog/domain/schemas/evidence";
import { parseOptionalTrimmedUuid } from "@watchdog/domain/schemas/shared";

export type UseDumpEvidenceOptions = {
  caseId: string;
  /** Empty string = unattached. */
  entityId: string;
  onSuccess?: (created: EvidenceRecord[]) => void;
};

export function useDumpEvidence({
  caseId,
  entityId,
  onSuccess,
}: UseDumpEvidenceOptions) {
  const queryClient = useQueryClient();
  const [dumpError, setDumpError] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);

  const clearDumpError = useCallback(() => {
    setDumpError(null);
  }, []);

  const targetEntityId =
    entityId === "" ? undefined : parseOptionalTrimmedUuid(entityId);

  const uploadMutation = useMutation({
    mutationFn: async (files: File[]) => {
      const created: EvidenceRecord[] = [];
      const failures: { name: string; message: string }[] = [];
      for (const [i, file] of files.entries()) {
        setUploadStatus(`Uploading ${i + 1}/${files.length}: ${file.name}`);
        try {
          // oxlint-disable-next-line no-await-in-loop -- sequential by design: progress status per file, avoid saturating upload bandwidth
          const uploaded = await uploadFileEvidence({
            caseId,
            file,
            label: file.name,
            entityId: targetEntityId,
          });
          created.push(uploaded);
        } catch (error) {
          failures.push({
            name: file.name,
            message: errMessage(error, couldnt("upload", "file")),
          });
        }
      }
      if (created.length === 0 && failures.length > 0) {
        throw new Error(
          failures
            .map((failure) => `${failure.name}: ${failure.message}`)
            .join("; ")
        );
      }
      return { created, failures };
    },
    onSuccess: async ({ created, failures }) => {
      setDumpError(null);
      if (failures.length > 0) {
        setDumpError(
          failures
            .map((failure) => `${failure.name}: ${failure.message}`)
            .join("; ")
        );
      }
      if (created.length > 0) {
        await invalidateAfterEvidenceMutation(queryClient, caseId);
        onSuccess?.(created);
      }
    },
    onError: (e) => {
      setDumpError(errMessage(e, couldnt("upload", "file")));
    },
    onSettled: () => {
      setUploadStatus(null);
    },
  });

  const pasteMutation = useMutation({
    mutationFn: async (data: {
      body: string;
      label?: string;
      sourceUrl?: string;
    }) =>
      orpc.evidence.createPaste.call(
        dumpPasteInputSchema.parse({
          caseId,
          ...data,
          entityId: targetEntityId,
        })
      ),
    onSuccess: async (created) => {
      setDumpError(null);
      toast.success("Paste saved");
      await invalidateAfterEvidenceMutation(queryClient, caseId);
      onSuccess?.([created]);
    },
    onError: (e) => {
      setDumpError(errMessage(e, couldnt("dump", "evidence")));
    },
  });

  const urlMutation = useMutation({
    mutationFn: async (data: { sourceUrl: string; label?: string }) =>
      orpc.evidence.createUrl.call(
        dumpUrlInputSchema.parse({
          caseId,
          ...data,
          entityId: targetEntityId,
        })
      ),
    onSuccess: async (created) => {
      setDumpError(null);
      toast.success("URL saved");
      await invalidateAfterEvidenceMutation(queryClient, caseId);
      onSuccess?.([created]);
    },
    onError: (e) => {
      setDumpError(errMessage(e, couldnt("dump", "evidence")));
    },
  });

  function onFiles(fileList: FileList | File[]) {
    const files = [...fileList];
    if (files.length === 0) return;
    setDumpError(null);
    void toast.promise(uploadMutation.mutateAsync(files), {
      loading: TOAST_UPLOAD_LOADING,
      success: ({ created, failures }) => {
        if (failures.length > 0) {
          const total = created.length + failures.length;
          return `${created.length} of ${total} files uploaded`;
        }
        return created.length === 1
          ? "File uploaded"
          : `${created.length} files uploaded`;
      },
      error: TOAST_UPLOAD_FAILED,
    });
  }

  const dumpingPaste = pasteMutation.isPending;
  const dumpingUrl = urlMutation.isPending;
  const uploading = uploadMutation.isPending;
  const busy = uploading || dumpingPaste || dumpingUrl;

  return {
    dumpError,
    clearDumpError,
    busy,
    uploading,
    dumpingPaste,
    dumpingUrl,
    uploadStatus,
    onFiles,
    onPaste: pasteMutation.mutate,
    onUrl: urlMutation.mutate,
  };
}
