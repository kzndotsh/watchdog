/**
 * Runs a real Cap against a scripted internet (`World`), the way the worker's collect stage runs
 * it: the Cap's own `run` over an `Egress` built by `makeJobEgress` (so the ledger records,
 * hashes and redacts every call exactly as in production), artifacts uploaded through core's
 * blob helper, and the report, logs and calls it leaves are what the Job stores. Only the network
 * is scripted; no Cap logic, schema or artifact format is restated here.
 */
import { Clock, Effect } from "effect";

import { uploadArtifactEffect } from "#core/blob";
import { runDomain } from "#core/infra";
import { CAPABILITIES, isSecretCredential } from "@watchdog/caps";
import {
  capBodyPolicy,
  runCapProvided,
  type CapArtifact,
  type CapContext,
} from "@watchdog/caps/sdk";
import { ValidationVendorError } from "@watchdog/caps/tools/errors";
import {
  Egress,
  egressPolicyFor,
  httpClientLayer,
  makeJobEgress,
  OutboundClient,
  type ProviderCall,
  type SafeFetchInit,
} from "@watchdog/caps/tools/http";
import type { EvidenceSnapshot } from "@watchdog/domain/schemas/evidence";
import { REPORT_JSON_ARTIFACT } from "@watchdog/domain/schemas/jobs";
import {
  asCaseId,
  parseJsonValue,
  type JsonValue,
} from "@watchdog/domain/schemas/shared";

import type { World, WorldResponse } from "./world/types";

/** The Cap's own definition, by id. */
export function seedCap(capabilityId: string) {
  const cap = CAPABILITIES.find((row) => row.id === capabilityId);
  if (cap === undefined) {
    throw new Error(`demo seed: unknown Cap ${capabilityId}`);
  }
  return cap;
}

/** Milliseconds since the run began; scripted calls move it forward as they "take" time. */
type RunClock = { ms: number };

const encoder = new TextEncoder();

function bodyBytes(body: unknown): Uint8Array {
  if (body === undefined) return new Uint8Array();
  return encoder.encode(typeof body === "string" ? body : JSON.stringify(body));
}

function isRedirect(step: WorldResponse): boolean {
  return (
    step.status >= 300 &&
    step.status < 400 &&
    step.headers?.location !== undefined
  );
}

/**
 * The scripted `fetch` of the outbound client: walks the world's redirect chain hop by hop,
 * reporting each hop and the final response to the call's ledger observer as the real
 * transport does.
 */
function scriptedFetch(world: World, clock: RunClock, clockNow: () => number) {
  return async (
    input: string | URL,
    init?: SafeFetchInit
  ): Promise<Response> => {
    const method = (init?.method ?? "GET").toUpperCase();
    const start = new URL(typeof input === "string" ? input : input.href);
    const scripted = world.http(start, method);
    if (scripted === undefined) {
      throw new Error(
        `demo seed: no scripted response for ${method} ${start.href}`
      );
    }
    const steps = Array.isArray(scripted) ? scripted : [scripted];
    const observer = init?.observer;
    let at = start;
    for (const [index, step] of steps.entries()) {
      init?.guard?.({
        url: at,
        hop: index,
        method,
        headers: [],
        hasBody: init.body !== undefined && init.body !== null,
      });
      observer?.hop(at);
      clock.ms += step.latencyMs ?? 40;
      observer?.attempt({ status: step.status });
      const location = step.headers?.location;
      if (
        isRedirect(step) &&
        location !== undefined &&
        init?.redirect !== "manual" &&
        index < steps.length - 1
      ) {
        at = new URL(location, at);
        continue;
      }
      const bytes = bodyBytes(step.body);
      const response = new Response(bytes.byteLength === 0 ? null : bytes, {
        status: step.status,
        headers: {
          date: new Date(clockNow()).toUTCString(),
          "content-length": String(bytes.byteLength),
          ...step.headers,
        },
      });
      const settled =
        observer?.settle(response, { url: at, truncated: () => false }) ??
        response;
      clock.ms += step.transferMs ?? 8;
      return settled;
    }
    throw new Error(`demo seed: empty scripted chain for ${start.href}`);
  };
}

export type SeedRunInput = {
  capabilityId: string;
  input: Record<string, unknown>;
  caseId: string;
  jobId: string;
  startedAt: Date;
  world: World;
  evidenceSnapshot?: EvidenceSnapshot;
};

export type SeedRunOutput = {
  artifacts: CapArtifact[];
  /** What the Cap and the collect stage wrote to the Job log, in order. */
  logs: string[];
  calls: readonly ProviderCall[];
  /** `report.json` as the Cap wrote it, or undefined for a Cap that writes none. */
  report: JsonValue | undefined;
  durationMs: number;
};

/** Run one Cap to the end against the world; a failure of the Cap rejects with its tag. */
export async function runSeedCap(run: SeedRunInput): Promise<SeedRunOutput> {
  const cap = seedCap(run.capabilityId);
  const caseId = asCaseId(run.caseId);
  const input = cap.input.parse(run.input);
  const clock: RunClock = { ms: 0 };
  const base = run.startedAt.getTime();
  const logs: string[] = [];
  const uploaded = new Map<string, Uint8Array>();
  const fetch = scriptedFetch(run.world, clock, () => base + clock.ms);
  const outbound = { fetch, fetchPrivateOrigin: fetch };
  const body = capBodyPolicy(cap);
  const { egress: recording, ledger } = makeJobEgress(outbound, {
    policy: egressPolicyFor(cap.contacts ?? [], input),
    bodyPolicy: body.kind === "hash_only" ? "hash_only" : "keep",
    now: () => base + clock.ms,
    tick: () => clock.ms,
  });
  // Scripted DNS, recorded by the same ledger as the resolver door.
  const resolve: (typeof recording)["resolve"] = (query) =>
    Effect.sync(() => {
      const name = query.name.toLowerCase();
      const scripted = run.world.dns[query.type](name);
      const started = clock.ms;
      const call = ledger.beginDirect({
        transport: "dns",
        method: query.type,
        url: `dns:${name}?type=${query.type}`,
        bodyKind: "dns_answer_json",
      });
      clock.ms = started + (scripted.latencyMs ?? 18);
      call.answered({
        status: scripted.rcode ?? 0,
        body: encoder.encode(JSON.stringify(scripted.answers)),
      });
      clock.ms = started + 1;
      return scripted.answers;
    });
  const egress = Egress.of({ ...recording, resolve });

  const ctx: CapContext<typeof input> = {
    input,
    caseId,
    jobId: run.jobId,
    signal: new AbortController().signal,
    scratchDir: "/tmp",
    log: (message) => {
      logs.push(message);
    },
    breachCredentialMode: "safe",
    credentialFingerprint: () => {
      throw new Error("demo seed: no seeded Cap fingerprints a credential");
    },
    ...(run.evidenceSnapshot === undefined
      ? {}
      : { evidenceSnapshot: run.evidenceSnapshot }),
    getCredential: (name) => {
      // Not a key: a placeholder the ledger masks in recorded URLs like any secret value.
      const value = `seed-fixture-${name.toLowerCase()}`;
      if (isSecretCredential(name)) ledger.registerSecret(name, value);
      return Effect.succeed(value);
    },
    hasCredential: () => Effect.succeed(true),
    uploadArtifact: (upload) =>
      Effect.tryPromise({
        try: async () =>
          runDomain(
            uploadArtifactEffect({
              caseId,
              bytes: upload.bytes,
              mime: upload.mime,
              name: upload.name,
            })
          ),
        catch: () =>
          new ValidationVendorError({
            message: "demo seed: object store upload failed",
          }),
      }).pipe(
        Effect.map((stored) => {
          const name = upload.name ?? "artifact";
          uploaded.set(name, upload.bytes);
          return {
            name,
            mime: stored.mime,
            uri: stored.uri,
            sha256: stored.sha256,
          };
        })
      ),
    readArtifact: () => Effect.succeed(new Uint8Array()),
  };

  const ticking = (): number => base + clock.ms;
  const program = cap.run(ctx).pipe(
    Effect.provide(httpClientLayer),
    Effect.provideService(Egress, egress),
    Effect.provideService(OutboundClient, OutboundClient.of(outbound)),
    Effect.provideService(Clock.Clock, {
      currentTimeMillisUnsafe: ticking,
      currentTimeMillis: Effect.sync(ticking),
      monotonicTimeNanosUnsafe: () => BigInt(clock.ms) * 1_000_000n,
      monotonicTimeNanos: Effect.sync(() => BigInt(clock.ms) * 1_000_000n),
      currentTimeNanosUnsafe: () => BigInt(ticking()) * 1_000_000n,
      currentTimeNanos: Effect.sync(() => BigInt(ticking()) * 1_000_000n),
      sleep: () => Effect.void,
    })
  );
  const result = await runCapProvided(program);
  const count = ledger.count();
  if (count > 0) logs.push(`provider calls recorded: ${count}`);
  const reportBytes = uploaded.get(REPORT_JSON_ARTIFACT);
  return {
    artifacts: result.artifacts,
    logs,
    calls: ledger.drain(),
    report:
      reportBytes === undefined
        ? undefined
        : parseJsonValue(new TextDecoder().decode(reportBytes)),
    durationMs: clock.ms,
  };
}
