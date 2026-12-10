import { DownloadIcon } from "lucide-react";
import type { ReactNode } from "react";

import { ScrollArea } from "#ui/components/scroll-area";
import { Separator } from "#ui/components/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "#ui/components/sheet";
import { useEvidenceBlob } from "@/domains/intake/hooks/use-evidence-blob";
import {
  evidenceShowsInlineText,
  evidenceTitle,
} from "@/domains/intake/lib/evidence";
import type { EvidenceRecord } from "@/domains/intake/types";
import { cn } from "@/lib/utils";
import { placeholderDeemphasisClass } from "@/shared/lib/placeholder-deemphasis";
import { MetaGrid } from "@/shared/ui/detail/meta-grid";
import { MetaGridItem } from "@/shared/ui/detail/meta-grid-item";
import { MetaRow } from "@/shared/ui/detail/meta-row";
import { ExternalUrl } from "@/shared/ui/display/external-url";
import { IdChip } from "@/shared/ui/display/id-chip";
import { Button } from "@/shared/ui/primitives/button";
import { RelativeTime } from "@/shared/ui/time/relative-time";
import { KindBadge } from "@/shared/ui/vocab";

function EvidencePreviewBody({
  evidence,
  caseId,
}: {
  evidence: EvidenceRecord;
  caseId: string;
}) {
  const {
    previewUrl,
    downloadUrl,
    loadingUrl,
    resolvedText,
    loadingBlob,
    blobPlaceholder,
  } = useEvidenceBlob(caseId, evidence);

  const isText = evidenceShowsInlineText(evidence);

  const title = evidenceTitle(evidence);

  let textContent: ReactNode = null;
  if (loadingBlob) {
    textContent = <p className="text-muted-foreground text-xs">Loading…</p>;
  } else if (resolvedText !== null && resolvedText !== "") {
    textContent = (
      <pre className="bg-muted max-h-64 overflow-y-auto rounded-md p-3 font-mono text-xs break-all whitespace-pre-wrap">
        {resolvedText}
      </pre>
    );
  }

  return (
    <>
      <SheetHeader>
        <div className="flex items-center gap-2">
          <KindBadge kind={evidence.kind} />
          {evidence.mime !== null && evidence.mime !== undefined ? (
            <span className="text-2xs text-muted-foreground font-mono">
              {evidence.mime}
            </span>
          ) : null}
        </div>
        <SheetTitle>{title}</SheetTitle>
        {evidence.notes !== null && evidence.notes !== "" ? (
          <SheetDescription>{evidence.notes}</SheetDescription>
        ) : null}
      </SheetHeader>

      <Separator />

      <ScrollArea
        className={cn("flex-1", placeholderDeemphasisClass(blobPlaceholder))}
      >
        <div className="flex flex-col gap-4 px-5 py-4">
          <MetaGrid>
            <MetaGridItem label="Captured">
              <RelativeTime value={evidence.capturedAt} />
            </MetaGridItem>
            <MetaGridItem label="Processed">
              {evidence.processedAt !== null &&
              evidence.processedAt !== undefined ? (
                <RelativeTime
                  value={evidence.processedAt}
                  className="text-success"
                />
              ) : (
                <span className="text-warning">No</span>
              )}
            </MetaGridItem>
            {evidence.sha256 !== null && evidence.sha256 !== undefined ? (
              <MetaGridItem label="SHA-256">
                <IdChip value={evidence.sha256} preset="sha256" isCopyable />
              </MetaGridItem>
            ) : null}
          </MetaGrid>

          {evidence.sourceUrl !== null && evidence.sourceUrl !== undefined ? (
            <MetaRow
              label="Source URL"
              className="flex-col items-start gap-1"
              labelClassName="text-xs"
            >
              <ExternalUrl href={evidence.sourceUrl} />
            </MetaRow>
          ) : null}

          {previewUrl !== null && previewUrl !== "" ? (
            <div className="flex flex-col gap-1">
              <span className="text-muted-foreground text-xs">Preview</span>
              <img
                src={previewUrl}
                alt={evidence.label ?? "evidence"}
                className="max-w-full rounded-md border"
              />
            </div>
          ) : null}

          {isText ? (
            <div className="flex flex-col gap-1">
              <span className="text-muted-foreground text-xs">Content</span>
              {textContent}
            </div>
          ) : null}
        </div>
      </ScrollArea>

      {evidence.uri !== null && evidence.uri !== undefined ? (
        <>
          <Separator />
          <div className="flex justify-end gap-2 px-5 py-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={
                loadingUrl || downloadUrl === null || downloadUrl === ""
              }
              onClick={() => {
                if (downloadUrl !== null && downloadUrl !== "")
                  window.open(downloadUrl, "_blank");
              }}
            >
              <DownloadIcon className="size-3.5" />
              {loadingUrl ? "Loading…" : "Download"}
            </Button>
          </div>
        </>
      ) : null}
    </>
  );
}

type EvidencePreviewDrawerProps = {
  evidence: EvidenceRecord | null;
  caseId: string;
  onClose: () => void;
};

export function EvidencePreviewDrawer({
  evidence,
  caseId,
  onClose,
}: EvidencePreviewDrawerProps) {
  return (
    <Sheet
      open={evidence !== null}
      onOpenChange={(open) => {
        if (open) return;
        onClose();
      }}
    >
      <SheetContent side="right" className="sm:max-w-lg">
        {evidence === null ? null : (
          <EvidencePreviewBody evidence={evidence} caseId={caseId} />
        )}
      </SheetContent>
    </Sheet>
  );
}
