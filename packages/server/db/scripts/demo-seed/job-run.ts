import { randomUUID } from "node:crypto";

import { readArtifactBytesEffect } from "#core/blob";
import { runDomain } from "#core/infra";
import {
  formatCapAvailabilityError,
  providerCallOutcomeRow,
  providerCallRequestRow,
  storeProviderCallBody,
} from "#core/jobs";
/**
 * What a seeded Job stores of its run: the output artifacts, the log, the summary, the pivots and
 * the provider calls. Each comes from the real Cap (`cap-run.ts`) and the real stage functions
 * (`interpret`, `pivots`, core's provider-call row mapping), so the Job Detail tabs hold what a
 * worker would have written.
 */
import {
  evidenceRepo,
  providerCallsRepo,
  type DbExec,
  type JobArtifact,
} from "#db";
import { capVersion, credentialSpecSlots } from "@watchdog/caps";
import type { ProviderCall } from "@watchdog/caps/tools/http";
import {
  evidenceSnapshotSchema,
  type EvidenceSnapshot,
} from "@watchdog/domain/schemas/evidence";
import { ENRICHED_MD_ARTIFACT } from "@watchdog/domain/schemas/jobs";
import {
  asCaseId,
  trimmedOrNull,
  type JobPivots,
  type JsonObject,
  type JsonValue,
} from "@watchdog/domain/schemas/shared";

import { runSeedCap, seedCap } from "./cap-run";
import { seedWorld } from "./world";

/** The wait between a Job being queued and a worker claiming it. */
const CLAIM_DELAY_MS = 1200;
/** The settle write after the Cap's last call. */
const SETTLE_DELAY_MS = 140;

/** A finished run, as the Job columns hold it. */
export type RecordedRun = {
  output: JobArtifact[];
  logs: string[];
  resultSummary: string | null;
  pivots: JobPivots | null;
  capVersion: string;
  startedAt: Date;
  finishedAt: Date;
  /** `report.json`, kept so a later cache hit reads the same report. */
  report: JsonValue | undefined;
  callIds: string[];
};

/** A run a later Job may reuse (a cache hit within the Cap's TTL). */
export type CacheSource = Pick<
  RecordedRun,
  "output" | "report" | "callIds" | "finishedAt" | "resultSummary" | "pivots"
> & { jobId: string; evidenceIds: string[] };

function inputOf(cap: ReturnType<typeof seedCap>, raw: JsonObject) {
  return cap.input.parse(raw);
}

/** The text the packer reads: an attestation's body, or a text file's stored bytes. */
async function evidenceText(
  row: { text: string | null; uri: string | null },
  enriched: JobArtifact[] | undefined
): Promise<string> {
  const enrichedMd = enriched?.find((art) => art.name === ENRICHED_MD_ARTIFACT);
  if (enrichedMd !== undefined) {
    const bytes = await runDomain(readArtifactBytesEffect(enrichedMd.uri));
    return new TextDecoder().decode(bytes);
  }
  if (row.text !== null || row.uri === null) return row.text ?? "";
  const bytes = await runDomain(readArtifactBytesEffect(row.uri));
  return new TextDecoder().decode(bytes);
}

async function evidenceSnapshotFor(
  exec: DbExec,
  caseId: string,
  input: JsonObject,
  packedAt: Date,
  enriched: ReadonlyMap<string, JobArtifact[]>
): Promise<EvidenceSnapshot> {
  const evidenceId = input.evidenceId;
  if (typeof evidenceId !== "string") {
    throw new TypeError("demo seed: a Process Cap needs input.evidenceId");
  }
  const row = await evidenceRepo.getActiveInCase(
    exec,
    asCaseId(caseId),
    evidenceId
  );
  if (row === null) throw new Error(`demo seed: no Evidence ${evidenceId}`);
  return evidenceSnapshotSchema.parse({
    evidenceId: row.id,
    caseId: row.caseId,
    ...(row.entityId === null ? {} : { entityId: row.entityId }),
    kind: row.kind,
    ...(row.label === null ? {} : { label: row.label }),
    text: await evidenceText(row, enriched.get(row.id)),
    ...(row.mime === null ? {} : { mime: row.mime }),
    sha256: row.sha256,
    uri: row.uri,
    packedAt: packedAt.toISOString(),
    packerVersion: 1,
  });
}

async function saveCalls(
  exec: DbExec,
  scope: { caseId: string; jobId: string },
  calls: readonly ProviderCall[],
  endedAt: Date
): Promise<string[]> {
  const runScope = {
    caseId: asCaseId(scope.caseId),
    jobId: scope.jobId,
    runId: randomUUID(),
  };
  const ids: string[] = [];
  for (const call of calls) {
    // oxlint-disable-next-line eslint/no-await-in-loop -- one call at a time, in the transaction
    const blobKey = await runDomain(storeProviderCallBody(runScope, call.body));
    // oxlint-disable-next-line eslint/no-await-in-loop -- see above
    await providerCallsRepo.insertRequest(
      exec,
      providerCallRequestRow(runScope, call)
    );
    // oxlint-disable-next-line eslint/no-await-in-loop -- see above
    await providerCallsRepo.insertOutcome(
      exec,
      providerCallOutcomeRow(runScope, call, blobKey, endedAt)
    );
    ids.push(call.id);
  }
  return ids;
}

function summaryAndPivots(
  cap: ReturnType<typeof seedCap>,
  report: JsonValue | undefined,
  input: unknown,
  snapshot: EvidenceSnapshot | undefined
): { resultSummary: string | null; pivots: JobPivots | null } {
  if (report === undefined) return { resultSummary: null, pivots: null };
  const interpreted = cap.interpret?.(report, {
    input,
    ...(snapshot?.entityId === undefined
      ? {}
      : { snapshotEntityId: snapshot.entityId }),
    ...(snapshot === undefined
      ? {}
      : { snapshotTextChars: snapshot.text.trim().length }),
  });
  return {
    resultSummary: trimmedOrNull(interpreted?.summary ?? null),
    pivots: cap.pivots?.(report) ?? null,
  };
}

/** Run the Cap for a Job as its worker would, and save the calls it made. */
export async function recordRun(
  exec: DbExec,
  job: {
    caseId: string;
    jobId: string;
    capabilityId: string;
    input: JsonObject;
    at: Date;
    suppressedCount: number;
    /** URL enrich output by the Evidence it read: a URL dump packs from `enriched.md`. */
    enriched: ReadonlyMap<string, JobArtifact[]>;
  }
): Promise<RecordedRun> {
  const cap = seedCap(job.capabilityId);
  const startedAt = new Date(job.at.getTime() + CLAIM_DELAY_MS);
  const snapshot = cap.jobPolicy?.needsEvidenceSnapshot
    ? await evidenceSnapshotFor(
        exec,
        job.caseId,
        job.input,
        startedAt,
        job.enriched
      )
    : undefined;
  const run = await runSeedCap({
    capabilityId: job.capabilityId,
    input: job.input,
    caseId: job.caseId,
    jobId: job.jobId,
    startedAt,
    world: seedWorld,
    ...(snapshot === undefined ? {} : { evidenceSnapshot: snapshot }),
  });
  const finishedAt = new Date(
    startedAt.getTime() + run.durationMs + SETTLE_DELAY_MS
  );
  const callIds = await saveCalls(
    exec,
    job,
    run.calls,
    new Date(startedAt.getTime() + run.durationMs)
  );
  const input = inputOf(cap, job.input);
  const { resultSummary, pivots } = summaryAndPivots(
    cap,
    run.report,
    input,
    snapshot
  );
  const logs = [...run.logs];
  if (snapshot !== undefined) {
    logs.unshift(`packed EvidenceSnapshot (${snapshot.text.length} chars)`);
  }
  if (job.suppressedCount > 0) {
    logs.push(`suppressed ${job.suppressedCount} known/rejected finding(s)`);
  }
  const ttl = cap.jobPolicy?.cacheTtlMs;
  if (
    ttl !== undefined &&
    ttl > 0 &&
    cap.kind !== "act" &&
    (cap.interpret === undefined || run.report !== undefined)
  ) {
    logs.push(`cache stored (ttl=${ttl}ms)`);
  }
  return {
    output: run.artifacts,
    logs,
    resultSummary,
    pivots,
    capVersion: capVersion(job.capabilityId),
    startedAt,
    finishedAt,
    report: run.report,
    callIds,
  };
}

/** A Job that reused a cached run: the source's artifacts and report, no calls of its own. */
export function recordCacheHit(
  job: { capabilityId: string; input: JsonObject; at: Date },
  source: CacheSource
): RecordedRun {
  const cap = seedCap(job.capabilityId);
  const startedAt = new Date(job.at.getTime() + CLAIM_DELAY_MS);
  const ttl = cap.jobPolicy?.cacheTtlMs ?? 0;
  const { resultSummary, pivots } = summaryAndPivots(
    cap,
    source.report,
    inputOf(cap, job.input),
    undefined
  );
  return {
    output: source.output,
    logs: [
      `cache hit (ttl=${ttl}ms) — reusing artifacts from prior Job ${source.jobId}`,
    ],
    resultSummary:
      resultSummary ?? source.resultSummary ?? "Reused prior Cap artifacts",
    pivots,
    capVersion: capVersion(job.capabilityId),
    startedAt,
    finishedAt: new Date(startedAt.getTime() + 90),
    report: source.report,
    callIds: [],
  };
}

/** The failure a preflight writes when the Cap's vault slot is empty: no run, no log, no calls. */
export function missingCredentialMessage(capabilityId: string): string {
  const cap = seedCap(capabilityId);
  const names = (cap.credentials ?? [])
    .flatMap((spec) => credentialSpecSlots(spec))
    .map((slot) => slot.name);
  return formatCapAvailabilityError(
    { ok: false, kind: "missing_credential", names },
    capabilityId
  );
}

export { CLAIM_DELAY_MS };
