import { DownloadIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Tabs, TabsContent } from "#ui/components/tabs";
import { EvidenceDetailHeader } from "@/domains/intake/components/evidence-detail-header";
import { EvidenceHeaderActions } from "@/domains/intake/components/evidence-header-actions";
import { EvidenceOutputTab } from "@/domains/intake/components/evidence-output-tab";
import { ProcessRunCard } from "@/domains/intake/components/process-run-card";
import { useEvidenceBlob } from "@/domains/intake/hooks/use-evidence-blob";
import type { IntakeEvidenceActions } from "@/domains/intake/hooks/use-intake-actions";
import {
  evidenceHasEnrichableUrl,
  evidenceTitle,
  latestEnrichOutput,
  tryParseEvidenceJson,
} from "@/domains/intake/lib/evidence";
import {
  collectRowForEvidence,
  jobActivityAt,
  jobsForRole,
  producingCapFromRow,
} from "@/domains/intake/lib/evidence-runs";
import { processRunCardDomId } from "@/domains/intake/lib/process-run-card-dom";
import { evidenceProviderCallsQuery } from "@/domains/intake/queries";
import type { EvidenceRecord } from "@/domains/intake/types";
import { FoundValuesSection } from "@/domains/jobs/components/found-values/found-values-section";
import { ProviderCallsSection } from "@/domains/jobs/components/provider-calls/provider-calls-section";
import { cn } from "@/lib/utils";
import type { PickerPort } from "@/shared/hooks/use-picker-source";
import { placeholderDeemphasisClass } from "@/shared/lib/placeholder-deemphasis";
import { ActiveTabBody } from "@/shared/ui/detail/active-tab-body";
import {
  ArtifactPreview,
  type ArtifactPreviewBody,
} from "@/shared/ui/detail/artifact-preview";
import { DetailEmpty } from "@/shared/ui/detail/detail-empty";
import { DetailFooter } from "@/shared/ui/detail/detail-footer";
import { MetaRow } from "@/shared/ui/detail/meta-row";
import { ExternalUrl } from "@/shared/ui/display/external-url";
import { IdChip } from "@/shared/ui/display/id-chip";
import { EmptyState } from "@/shared/ui/feedback/empty-state";
import { FetchErrorAlert } from "@/shared/ui/feedback/fetch-error-alert";
import { ComposerShell } from "@/shared/ui/fields/composer-shell";
import type { EntityOption } from "@/shared/ui/fields/entity-combobox";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/primitives/alert-dialog";
import { Button } from "@/shared/ui/primitives/button";
import type { FoundValueRecord } from "@watchdog/domain/schemas/jobs";
import {
  isLiveJobStatus,
  isOpenJobStatus,
  type EgressClass,
} from "@watchdog/domain/schemas/shared";
import type { JobListRecord } from "@watchdog/server/core/jobs";

type DetailTab = "content" | "output" | "jobs" | "found" | "calls";

function noPreviewMessage(canEnrich: boolean, hasUri: boolean) {
  if (canEnrich) {
    return "URL dumps are link metadata until Enrich. Open the Output tab after Enrich finishes.";
  }
  return hasUri
    ? "Download the blob to inspect this file."
    : "This Evidence has no stored body yet.";
}

export type EvidenceDetailProps = {
  evidence: EvidenceRecord | null;
  caseId: string;
  jobs: JobListRecord[];
  /** A Job to open on: the Jobs tab, scrolled to its card. */
  focusJobId?: string | null;
  /** The Entity picker port: the attached Entity is titled by id and the editor searches the server. */
  entityPort: PickerPort<EntityOption>;
  allowedEgress?: readonly EgressClass[];
  actions: IntakeEvidenceActions;
  /** Offer "Add to Entity" on the Found tab (the producing Job's values); Collect owns the dialog. */
  onAddFoundValue?: (jobId: string, value: FoundValueRecord) => void;
};

type EvidenceJobsTabProps = {
  relatedJobs: JobListRecord[];
  canEnrich: boolean;
  focusedJobId: string | null;
  onFocusedJobChange: (jobId: string | null) => void;
};

function EvidenceJobsTab({
  relatedJobs,
  canEnrich,
  focusedJobId,
  onFocusedJobChange,
}: EvidenceJobsTabProps) {
  if (relatedJobs.length === 0) {
    return (
      <EmptyState
        size="sm"
        intent="blank-slate"
        items="Cap runs"
        title="No Cap runs"
        description={
          canEnrich
            ? "Enrich writes Job output (see Output tab). Harvest / Extract propose identifiers into Triage when an Entity is attached."
            : "Harvest (deterministic) or Extract (AI) propose identifiers from Evidence text. Analyze file / Analyze EML run from Collect — they are not Harvest. With an Entity attached, candidates land in Triage."
        }
      />
    );
  }
  const isFocusShown =
    focusedJobId !== null && relatedJobs.some((job) => job.id === focusedJobId);
  return (
    <div className="flex flex-col gap-2">
      {relatedJobs.map((job, i) => {
        const open = isOpenJobStatus(job.status);
        const isFocused = focusedJobId === job.id;
        // Only a focused Job that is on this tab controls the cards: a step Job is not.
        const isControlled = isFocusShown;
        return (
          <ProcessRunCard
            key={job.id}
            job={job}
            open={isControlled ? isFocused : undefined}
            defaultOpen={isControlled ? undefined : open || i === 0}
            isHighlighted={isFocused}
            onOpenChange={(next) => {
              if (!next && isFocused) onFocusedJobChange(null);
            }}
          />
        );
      })}
    </div>
  );
}

function evidenceContentBody({
  canEnrich,
  previewUrl,
  isLoadingBlob,
  resolvedText,
  mime,
  title,
  hasUri,
}: {
  canEnrich: boolean;
  previewUrl: string | null;
  isLoadingBlob: boolean;
  resolvedText: string | null;
  mime: string | null;
  title: string;
  hasUri: boolean;
}): ArtifactPreviewBody {
  if (isLoadingBlob) return { kind: "loading" };

  if (previewUrl !== null && previewUrl !== "") {
    return {
      kind: "custom",
      children: (
        <img
          src={previewUrl}
          alt={title}
          className="border-border max-w-full rounded-md border"
        />
      ),
    };
  }

  if (resolvedText !== null && resolvedText !== "") {
    const resolvedMime = mime ?? "text/plain";
    if (resolvedMime.includes("json")) {
      const parsed = tryParseEvidenceJson(resolvedText);
      if (parsed.ok) {
        return { kind: "json", data: parsed.data, defaultExpanded: 2 };
      }
      return { kind: "text", code: resolvedText, mime: "text/plain" };
    }
    return { kind: "text", code: resolvedText, mime: resolvedMime };
  }

  return {
    kind: "custom",
    children: (
      <EmptyState
        size="sm"
        intent="blank-slate"
        items="preview"
        title="No inline preview"
        description={noPreviewMessage(canEnrich, hasUri)}
      />
    ),
  };
}

type EvidenceContentPanelProps = {
  evidence: EvidenceRecord;
  canEnrich: boolean;
  previewUrl: string | null;
  isLoadingBlob: boolean;
  resolvedText: string | null;
  hasUri: boolean;
  contentLoadError: string | null;
  onRetryContent: () => void;
};

function EvidenceContentPanel({
  evidence,
  canEnrich,
  previewUrl,
  isLoadingBlob,
  resolvedText,
  hasUri,
  contentLoadError,
  onRetryContent,
}: EvidenceContentPanelProps) {
  const title = evidenceTitle(evidence);
  const notes =
    evidence.notes !== null && evidence.notes !== "" ? evidence.notes : null;

  return (
    <div className="flex flex-col gap-3">
      {notes === null ? null : (
        <ComposerShell density="dense" className="gap-0 px-2.5 py-2">
          <p className="text-muted-foreground text-xs leading-snug">{notes}</p>
        </ComposerShell>
      )}
      {contentLoadError ? (
        <FetchErrorAlert error={contentLoadError} onRetry={onRetryContent} />
      ) : (
        <ArtifactPreview
          name={title}
          defaultOpen
          headerAction={
            evidence.sha256 !== null && evidence.sha256 !== "" ? (
              <IdChip
                value={evidence.sha256}
                preset="sha256"
                isCopyable
                className="min-w-0"
              />
            ) : undefined
          }
          meta={
            evidence.sourceUrl !== null && evidence.sourceUrl !== "" ? (
              <MetaRow
                label="Source URL"
                className="flex-col items-start gap-1"
                labelClassName="text-xs"
              >
                <ExternalUrl href={evidence.sourceUrl} />
              </MetaRow>
            ) : undefined
          }
          body={evidenceContentBody({
            canEnrich,
            previewUrl,
            isLoadingBlob,
            resolvedText,
            mime: evidence.mime,
            title,
            hasUri,
          })}
        />
      )}
    </div>
  );
}

export function EvidenceDetail({
  evidence,
  caseId,
  jobs,
  focusJobId = null,
  entityPort,
  allowedEgress,
  actions,
  onAddFoundValue,
}: EvidenceDetailProps) {
  // Callers remount this component with `key={evidence.id}` on selection
  // change, so this only needs to compute the initial tab once per evidence.
  const collectRow = useMemo(() => {
    if (!evidence) return null;
    return collectRowForEvidence(evidence, jobs);
  }, [evidence, jobs]);
  const [tab, setTab] = useState<DetailTab>(() => {
    if (!evidence) return "content";
    const row = collectRowForEvidence(evidence, jobs);
    const enrichJobs = jobsForRole(row, "enrich");
    const producing = producingCapFromRow(row);
    const isFocusListed = [
      ...enrichJobs,
      ...jobsForRole(row, "process"),
      ...(producing === null ? [] : [producing]),
    ].some((job) => job.id === focusJobId);
    if (focusJobId !== null && isFocusListed) return "jobs";
    if (latestEnrichOutput(enrichJobs) !== null) return "output";
    const hasJobs =
      jobsForRole(row, "process").length > 0 || enrichJobs.length > 0;
    return hasJobs ? "jobs" : "content";
  });
  const [shouldHideOpen, setShouldHideOpen] = useState(false);
  const [focusedJobId, setFocusedJobId] = useState<string | null>(focusJobId);
  const isHidden = Boolean(evidence?.deletedAt);

  const processJobs = useMemo(
    () => jobsForRole(collectRow, "process"),
    [collectRow]
  );
  const enrichJobs = useMemo(
    () => jobsForRole(collectRow, "enrich"),
    [collectRow]
  );
  const enrichOutput = useMemo(
    () => latestEnrichOutput(enrichJobs),
    [enrichJobs]
  );
  const enrichRunning = useMemo(
    () => enrichJobs.some((j) => isLiveJobStatus(j.status)),
    [enrichJobs]
  );
  const canEnrich = Boolean(evidence && evidenceHasEnrichableUrl(evidence));
  const producingCap = useMemo(
    () => producingCapFromRow(collectRow),
    [collectRow]
  );
  const relatedJobs = useMemo(() => {
    const fromCap = producingCap === null ? [] : [producingCap];
    const ids = new Set(fromCap.map((j) => j.id));
    const rest = [...enrichJobs, ...processJobs].filter((j) => !ids.has(j.id));
    return [...fromCap, ...rest].sort(
      (a, b) => Date.parse(jobActivityAt(b)) - Date.parse(jobActivityAt(a))
    );
  }, [producingCap, enrichJobs, processJobs]);

  useEffect(() => {
    let frame = 0;
    if (tab === "jobs" && focusedJobId !== null) {
      frame = requestAnimationFrame(() => {
        document
          .querySelector(`#${CSS.escape(processRunCardDomId(focusedJobId))}`)
          ?.scrollIntoView({
            block: "nearest",
            behavior: "smooth",
          });
      });
    }
    return () => {
      if (frame !== 0) {
        cancelAnimationFrame(frame);
      }
    };
  }, [tab, focusedJobId]);

  const {
    previewUrl,
    downloadUrl,
    loadingUrl,
    resolvedText,
    loadingBlob,
    hasUri,
    blobPlaceholder,
    contentLoadError,
    retryContent,
  } = useEvidenceBlob(caseId, evidence);

  function handleAttachEntity(entityId: string) {
    actions.onAttachEntity(entityId);
  }

  function handleShowProducingRun(jobId: string) {
    setFocusedJobId(jobId);
    setTab("jobs");
  }

  if (!evidence) {
    return (
      <DetailEmpty
        title="Select evidence"
        description="Choose a dump from the queue to view content, Enrich output, and Cap jobs."
      />
    );
  }

  const processed = Boolean(evidence.processedAt);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <Tabs
        value={tab}
        onValueChange={(v) => {
          if (typeof v !== "string") return;
          if (
            v === "content" ||
            v === "output" ||
            v === "jobs" ||
            v === "found" ||
            v === "calls"
          ) {
            setTab(v);
            if (v !== "jobs") setFocusedJobId(null);
          }
        }}
        className="flex min-h-0 flex-1 flex-col"
      >
        <EvidenceDetailHeader
          evidence={evidence}
          isHidden={isHidden}
          producingCap={producingCap}
          entityPort={entityPort}
          canEnrich={canEnrich}
          enrichJobs={enrichJobs}
          enrichOutput={enrichOutput}
          relatedJobs={relatedJobs}
          isAttaching={actions.isAttaching}
          onAttachEntity={handleAttachEntity}
          onShowProducingRun={handleShowProducingRun}
        />

        <div
          className={cn(
            "p-inset min-h-0 flex-1 overflow-y-auto",
            placeholderDeemphasisClass(blobPlaceholder)
          )}
        >
          <TabsContent value="content" className="mt-0">
            <ActiveTabBody isActive={tab === "content"}>
              <EvidenceContentPanel
                evidence={evidence}
                canEnrich={canEnrich}
                previewUrl={previewUrl}
                isLoadingBlob={loadingBlob}
                resolvedText={resolvedText}
                hasUri={hasUri}
                contentLoadError={contentLoadError}
                onRetryContent={retryContent}
              />
            </ActiveTabBody>
          </TabsContent>

          <TabsContent value="output" className="mt-0">
            <ActiveTabBody isActive={tab === "output"}>
              <EvidenceOutputTab
                caseId={caseId}
                isEnrichRunning={enrichRunning}
                enrichOutput={enrichOutput}
              />
            </ActiveTabBody>
          </TabsContent>

          <TabsContent value="jobs" className="mt-0">
            <ActiveTabBody isActive={tab === "jobs"}>
              <EvidenceJobsTab
                relatedJobs={relatedJobs}
                canEnrich={canEnrich}
                focusedJobId={focusedJobId}
                onFocusedJobChange={setFocusedJobId}
              />
            </ActiveTabBody>
          </TabsContent>

          {producingCap === null ? null : (
            <TabsContent value="found" className="mt-0">
              <ActiveTabBody isActive={tab === "found"}>
                <FoundValuesSection
                  caseId={caseId}
                  jobId={producingCap.id}
                  isLive={
                    producingCap.status === "queued" ||
                    producingCap.status === "running"
                  }
                  onAdd={
                    onAddFoundValue === undefined
                      ? undefined
                      : (value) => {
                          onAddFoundValue(producingCap.id, value);
                        }
                  }
                />
              </ActiveTabBody>
            </TabsContent>
          )}

          <TabsContent value="calls" className="mt-0">
            <ActiveTabBody isActive={tab === "calls"}>
              <ProviderCallsSection
                caseId={caseId}
                options={evidenceProviderCallsQuery(caseId, evidence.id)}
                subject="evidence"
              />
            </ActiveTabBody>
          </TabsContent>
        </div>
      </Tabs>

      <DetailFooter
        leading={
          !isHidden && evidence.uri !== null && evidence.uri !== "" ? (
            <Button
              type="button"
              variant="ghost"
              disabled={
                loadingUrl || downloadUrl === null || downloadUrl === ""
              }
              onClick={() => {
                if (downloadUrl !== null && downloadUrl !== "")
                  window.open(downloadUrl, "_blank");
              }}
            >
              <DownloadIcon className="size-3.5" data-icon="inline-start" />
              {loadingUrl ? "Loading…" : "Download"}
            </Button>
          ) : null
        }
      >
        <EvidenceHeaderActions
          isHidden={isHidden}
          actions={actions}
          canEnrich={canEnrich}
          isProcessed={processed}
          allowedEgress={allowedEgress}
          onHideRequested={() => {
            setShouldHideOpen(true);
          }}
        />
      </DetailFooter>

      <AlertDialog open={shouldHideOpen} onOpenChange={setShouldHideOpen}>
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Hide Evidence</AlertDialogTitle>
            <AlertDialogDescription>
              Remove this dump from the active queue. It stays in the Case —
              open Filters → Hidden to restore it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setShouldHideOpen(false);
                actions.onHide();
              }}
            >
              Hide
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
