import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

import { artifactContentQuery } from "@/domains/jobs/artifact-queries";
import {
  artifactContentInput,
  artifactQueryText,
  artifactShaChipValue,
  resolveArtifactHeaderAction,
  resolveArtifactTextContent,
} from "@/domains/jobs/components/artifact-content-helpers";
import { artifactBodyFromContent } from "@/domains/jobs/lib/artifact-body-from-content";
import { cn } from "@/lib/utils";
import { listPending } from "@/shared/lib/list-pending";
import { placeholderDeemphasisClass } from "@/shared/lib/placeholder-deemphasis";
import { queryEnabledFlag } from "@/shared/lib/query-enabled";
import { queryLoadError } from "@/shared/lib/query-load-error";
import { ArtifactPreview } from "@/shared/ui/detail/artifact-preview";
import { IdChip } from "@/shared/ui/display/id-chip";
import { FetchErrorAlert } from "@/shared/ui/feedback/fetch-error-alert";

type ArtifactContentProps = {
  mime: string;
  name: string;
  /** When set, shows a sha256 IdChip in the artifact header. */
  sha256?: string;
  className?: string;
  headerAction?: ReactNode;
  /** Forwarded to ArtifactPreview — start open or collapsed. */
  defaultOpen?: boolean;
} & (
  | {
      caseId: string;
      jobId: string;
      sha256: string;
    }
  | {
      caseId: string;
      evidenceId: string;
    }
);

function sha256Chip(shaValue: string | null): ReactNode | null {
  if (shaValue === null) return null;
  return (
    <IdChip value={shaValue} preset="sha256" isCopyable className="min-w-0" />
  );
}

/**
 * Fetches artifact text via Query + `artifactContentQuery` (`jobs.artifactText` / `evidence.text`).
 * Shared by Jobs + Intake Detail.
 */
export function ArtifactContent(props: ArtifactContentProps) {
  const {
    mime,
    name,
    sha256,
    className,
    headerAction,
    defaultOpen = true,
  } = props;
  const [open, setOpen] = useState(defaultOpen);

  const contentInput = artifactContentInput(props, mime);
  const contentQueryOptions = artifactContentQuery(contentInput);
  const contentQueryEnabled =
    open && queryEnabledFlag(contentQueryOptions.enabled);
  const contentQuery = useQuery({
    ...contentQueryOptions,
    enabled: contentQueryEnabled,
  });
  const contentPending = listPending(contentQuery, {
    isEnabled: contentQueryEnabled,
  });
  const contentLoadErrorMessage = open
    ? queryLoadError(contentQuery, contentPending, "Failed to load artifact")
    : null;
  const hasContentLoadError = contentLoadErrorMessage !== null;

  const content = resolveArtifactTextContent(
    open,
    contentPending || (open && contentQuery.isFetching && contentQuery.isError),
    hasContentLoadError,
    artifactQueryText(contentQuery.data)
  );
  const shaChip = sha256Chip(artifactShaChipValue(sha256));
  const body = contentLoadErrorMessage
    ? {
        kind: "custom" as const,
        children: (
          <FetchErrorAlert
            error={contentLoadErrorMessage}
            onRetry={() => {
              void contentQuery.refetch();
            }}
          />
        ),
      }
    : artifactBodyFromContent(content, mime);

  return (
    <ArtifactPreview
      name={name}
      mime={mime}
      className={cn(
        className,
        placeholderDeemphasisClass(contentQuery.isPlaceholderData)
      )}
      open={open}
      onOpenChange={setOpen}
      headerAction={resolveArtifactHeaderAction(headerAction, shaChip)}
      body={body}
    />
  );
}
