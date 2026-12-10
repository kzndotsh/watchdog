import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render as rtlRender,
  screen,
  waitFor,
} from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";

import type { CredentialSlot } from "@watchdog/server/core/vault";

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

vi.stubGlobal("ResizeObserver", ResizeObserverMock);

const useQueryMock = vi.hoisted(() => vi.fn());
const deleteMutateMock = vi.hoisted(() => vi.fn());

vi.mock("@tanstack/react-query", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-query")>();
  return {
    ...actual,
    useQuery: (...args: unknown[]) => useQueryMock(...args),
    useMutation: (options: {
      mutationFn: (name: string) => Promise<unknown>;
      onSuccess?: () => void | Promise<void>;
      onError?: (error: unknown) => void;
    }) => ({
      mutate: (name: string) => {
        void options
          .mutationFn(name)
          .then(() => options.onSuccess?.())
          .catch((error) => options.onError?.(error));
        deleteMutateMock(name);
      },
      isPending: false,
    }),
  };
});

vi.mock("@/lib/orpc-client", async () =>
  (await import("@/testing/orpc-client")).orpcClientModuleDouble()
);

vi.mock("@/app/lib/query-invalidation", () => ({
  invalidateAfterCredentialMutation: vi.fn(),
}));

vi.mock("@/shared/ui/feedback/toast", async () => {
  const { toastModuleDouble } = await import("@/testing/toast-double");
  return toastModuleDouble();
});

import { SettingsCredentialsForm } from "@/domains/settings/components/settings-credentials-form";
import {
  SETTINGS_CREDENTIALS_SKELETON_CONNECTED_ROWS,
  SETTINGS_CREDENTIALS_SKELETON_DISCONNECTED_ROWS,
} from "@/shared/ui/skeletons/constants";
import { procedureDouble } from "@/testing/orpc-client";
import { createTestRouter, testRouterWrapper } from "@/testing/test-router";

const putCredentialFn = procedureDouble("credentials.put");
const deleteCredentialFn = procedureDouble("credentials.delete");

/** The component reads the router (unsaved-changes guard), so it renders under a real one. */
const wrapper = testRouterWrapper(createTestRouter());
const render = (ui: ReactElement) => rtlRender(ui, { wrapper });

const CONNECTED: CredentialSlot = {
  name: "SHODAN_API_KEY",
  label: "Shodan",
  description: "Shodan API key for host lookup caps.",
  configured: true,
  updatedAt: "2026-01-01T12:00:00.000Z",
  breachDisabled: false,
};

const DISCONNECTED: CredentialSlot = {
  name: "HIBP_API_KEY",
  label: "Have I Been Pwned",
  description: "HIBP API key for breach lookup.",
  configured: false,
  updatedAt: null,
  breachDisabled: false,
};

function queryLoaded<T>(data: T) {
  return {
    data,
    isFetched: true,
    isLoading: false,
    isError: false,
    isPlaceholderData: false,
    refetch: vi.fn(),
  };
}

function queryPendingWithError(error: Error) {
  return {
    data: undefined,
    isFetched: true,
    isLoading: false,
    isError: true,
    error,
    isPlaceholderData: false,
    isFetching: true,
    refetch: vi.fn(),
  };
}

function renderForm(slots: CredentialSlot[]) {
  useQueryMock.mockReturnValue(queryLoaded(slots));

  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={client}>
      <SettingsCredentialsForm />
    </QueryClientProvider>
  );
}

describe("SettingsCredentialsForm", () => {
  it("shows a skeleton shaped like the slot groups while loading", () => {
    useQueryMock.mockReturnValue({
      data: undefined,
      isFetched: false,
      isLoading: true,
      isError: false,
      isPlaceholderData: false,
      refetch: vi.fn(),
    });
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    const { container } = render(
      <QueryClientProvider client={client}>
        <SettingsCredentialsForm />
      </QueryClientProvider>
    );

    expect(screen.getByRole("status")).toHaveTextContent("Loading credentials");
    expect(
      container.querySelectorAll(
        '[data-slot="settings-credentials-skeleton-group"]'
      )
    ).toHaveLength(2);
    expect(
      container.querySelectorAll(
        '[data-slot="settings-credentials-skeleton-row"]'
      )
    ).toHaveLength(
      SETTINGS_CREDENTIALS_SKELETON_CONNECTED_ROWS +
        SETTINGS_CREDENTIALS_SKELETON_DISCONNECTED_ROWS
    );
  });

  it("shows an empty state when no credential slots exist", () => {
    renderForm([]);
    expect(screen.getByText("No services to connect yet.")).toBeInTheDocument();
  });

  it("shows loading instead of an error while credentials are refetching", () => {
    useQueryMock.mockReturnValue(
      queryPendingWithError(new Error("Credentials unavailable"))
    );

    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={client}>
        <SettingsCredentialsForm />
      </QueryClientProvider>
    );

    expect(
      screen.queryByText("Credentials unavailable")
    ).not.toBeInTheDocument();
  });

  it("groups connected and disconnected slots with the expected actions", () => {
    renderForm([CONNECTED, DISCONNECTED]);

    expect(screen.getByText("Connected")).toBeInTheDocument();
    expect(screen.getByText("Not connected")).toBeInTheDocument();
    expect(screen.getByText("Shodan")).toBeInTheDocument();
    expect(screen.getByText("Have I Been Pwned")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Update" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Connect" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove" })).toBeInTheDocument();
    expect(
      screen.getByLabelText("Pending", { selector: "[data-status='pending']" })
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText("Succeeded", {
        selector: "[data-status='succeeded']",
      })
    ).toBeInTheDocument();
  });

  it("saves a secret from the configure dialog", async () => {
    putCredentialFn.mockResolvedValue(CONNECTED);

    renderForm([DISCONNECTED]);
    fireEvent.click(screen.getByRole("button", { name: "Connect" }));

    expect(
      screen.getByRole("heading", { name: "Connect Have I Been Pwned" })
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("API key / secret"), {
      target: { value: "secret-value" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Connect" }));

    await waitFor(() => {
      expect(putCredentialFn).toHaveBeenCalledWith({
        name: "HIBP_API_KEY",
        secret: "secret-value",
      });
    });
  });

  it("shows save errors inside the configure dialog", async () => {
    putCredentialFn.mockRejectedValue(new Error("vault locked"));

    renderForm([DISCONNECTED]);
    fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    fireEvent.change(screen.getByLabelText("API key / secret"), {
      target: { value: "secret-value" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Connect" }));

    await waitFor(() => {
      expect(
        screen.getByRole("alertdialog").querySelector("[role='alert']")
      ).toHaveTextContent("vault locked");
    });
  });

  it("removes a configured credential after type-to-confirm", async () => {
    deleteCredentialFn.mockResolvedValue({ ok: true });

    renderForm([CONNECTED]);
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));

    expect(
      screen.getByRole("heading", { name: "Remove credential" })
    ).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("SHODAN_API_KEY"), {
      target: { value: "SHODAN_API_KEY" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Remove credential" }));

    await waitFor(() => {
      expect(deleteMutateMock).toHaveBeenCalledWith("SHODAN_API_KEY");
      expect(deleteCredentialFn).toHaveBeenCalledWith({
        name: "SHODAN_API_KEY",
      });
    });
  });

  it("explains a breach credential slot while the breach Caps are off", () => {
    renderForm([CONNECTED, { ...DISCONNECTED, breachDisabled: true }]);

    expect(screen.getAllByText("WD_BREACH_CAPS")).toHaveLength(1);
    expect(
      screen.getByRole("link", { name: "Read what enabling means" })
    ).toBeInTheDocument();
  });

  it("shows no breach note for an ordinary slot", () => {
    renderForm([CONNECTED, DISCONNECTED]);

    expect(screen.queryByText("WD_BREACH_CAPS")).toBeNull();
  });
});
