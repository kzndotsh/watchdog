import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import type { EntityRecord } from "@/domains/entities/types";
import { testCaseId } from "@watchdog/domain/schemas/testing";
import { testId } from "@watchdog/domain/test-kit";

vi.mock("@/lib/orpc-client", async () =>
  (await import("@/testing/orpc-client")).orpcClientModuleDouble()
);

vi.mock("@/shared/ui/feedback/toast", async () => {
  const { toastModuleDouble } = await import("@/testing/toast-double");
  return toastModuleDouble();
});

vi.mock("@/app/lib/query-invalidation", () => ({
  invalidateAfterEntityChanged: vi.fn().mockResolvedValue(undefined),
  invalidateAfterTaskMutation: vi.fn().mockResolvedValue(undefined),
}));

const useQueryMock = vi.hoisted(() => vi.fn());
const useInfiniteQueryMock = vi.hoisted(() => vi.fn());

vi.mock("@tanstack/react-query", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-query")>();
  return {
    ...actual,
    useQuery: (...args: unknown[]) => useQueryMock(...args),
    useInfiniteQuery: (...args: unknown[]) => useInfiniteQueryMock(...args),
    useMutation: () => ({
      mutate: vi.fn(),
      mutateAsync: vi.fn(),
      isPending: false,
    }),
  };
});

import { useDossierShell } from "@/domains/dossier/hooks/use-dossier-shell";

const ENTITY: EntityRecord = {
  version: 1,
  id: testId(20),
  caseId: testCaseId(10),
  slug: "alpha",
  name: "Alpha Entity",
  kind: "person",
  summary: null,
  notes: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

/** A key's domain: its first segment, or the first part of an oRPC key's procedure path. */
function keyRoot(queryKey: readonly unknown[]): string {
  const [head] = queryKey;
  return String(Array.isArray(head) ? head[0] : head);
}

function isEvidenceQuery(
  options: unknown
): options is { queryKey: readonly unknown[]; enabled?: boolean } {
  return (
    typeof options === "object" &&
    options !== null &&
    "queryKey" in options &&
    Array.isArray(options.queryKey) &&
    keyRoot(options.queryKey) === "evidence"
  );
}

/** One settled first page of a list view, with its total. */
function listPage(count: number) {
  return {
    data: {
      pages: [
        {
          items: [{ id: "row-1" }],
          nextCursor: null,
          total: { count, isCapped: false },
        },
      ],
      pageParams: [undefined],
    },
    isFetched: true,
    isError: false,
    isLoading: false,
    isPlaceholderData: false,
    hasNextPage: false,
  };
}

function renderShell() {
  useQueryMock.mockClear();
  // Each list tab's first page: its total is the tab's count.
  const totals: Readonly<Record<string, number>> = {
    claims: 1,
    edges: 4,
    events: 3,
    questions: 6,
    identifiers: 2,
    evidence: 5,
  };
  useInfiniteQueryMock.mockImplementation(
    (options: { queryKey: readonly unknown[] }) =>
      listPage(totals[keyRoot(options.queryKey)] ?? 0)
  );
  useQueryMock.mockImplementation(
    (options: { queryKey: readonly unknown[] }) => {
      switch (keyRoot(options.queryKey)) {
        case "tasks": {
          // The Entity's board (`tasks.board`): its open cards only.
          return {
            data: { items: [{ status: "backlog" }], isTruncated: false },
            isFetched: true,
            isError: false,
            isLoading: false,
            isPlaceholderData: false,
          };
        }
        case "evidence": {
          // Only the preview's one item by id (`evidenceByIdQuery`), and only once asked for.
          const [path, operation] = options.queryKey as readonly [
            readonly string[],
            { readonly input?: { readonly evidenceId?: string } },
          ];
          const isAsked =
            path[1] === "get" &&
            (options as { enabled?: boolean }).enabled !== false;
          return {
            data: isAsked
              ? { id: operation.input?.evidenceId, entityId: ENTITY.id }
              : undefined,
            isFetched: isAsked,
            isError: false,
            isLoading: false,
            isPlaceholderData: false,
          };
        }
        default: {
          return {
            data: [],
            isFetched: true,
            isError: false,
            isLoading: false,
            isPlaceholderData: false,
          };
        }
      }
    }
  );

  const client = new QueryClient();
  return renderHook(() => useDossierShell(testId(10), ENTITY), {
    wrapper: ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client }, children),
  });
}

describe("useDossierShell", () => {
  it("counts every list tab from its first page and opens the evidence preview by id", () => {
    const { result } = renderShell();

    // Every list tab counts from its list's first-page total, never a whole read (#585).
    expect(
      [
        result.current.claimCount,
        result.current.connectionCount,
        result.current.eventCount,
        result.current.questionCount,
      ].map((count) => count.total?.count)
    ).toEqual([1, 4, 3, 6]);
    // The Tasks tab counts the Entity's open board cards; "1+" form only once the board was cut.
    expect(result.current.taskCount.total).toEqual({
      count: 1,
      isCapped: false,
    });
    // Identifiers and Evidence count from their list's first-page total, not a whole read.
    expect(result.current.identifierCount.total).toEqual({
      count: 2,
      isCapped: false,
    });
    expect(result.current.evidenceCount.total).toEqual({
      count: 5,
      isCapped: false,
    });

    act(() => {
      result.current.handleEvidenceClick(testId(77));
    });
    expect(result.current.previewEvidence?.id).toBe(testId(77));
    act(() => {
      result.current.closeEvidencePreview();
    });
    expect(result.current.previewEvidence).toBeNull();
    expect(result.current.isEditOpen).toBe(false);
    expect(useQueryMock).toHaveBeenCalled();
  });

  it("reads no Case-wide Evidence: only the preview's item, once a chip is clicked", () => {
    renderShell();
    const evidenceCalls = useQueryMock.mock.calls
      .map((call: unknown[]) => call[0])
      .filter(isEvidenceQuery);
    expect(evidenceCalls.length).toBeGreaterThan(0);
    expect(
      evidenceCalls.every(
        (options) =>
          JSON.stringify(options.queryKey[0]) === '["evidence","get"]' &&
          options.enabled === false
      )
    ).toBe(true);
  });
});
