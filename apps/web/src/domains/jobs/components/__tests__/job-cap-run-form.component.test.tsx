import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render as baseRender, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";

import type { CaseEgress } from "@/domains/cases/types";
import { JobCapRunForm } from "@/domains/jobs/components/job-cap-run-form";
import type { CapListItem } from "@/domains/jobs/types";
import {
  emptyEntityPickerPort,
  pickerTestWrapper,
} from "@/testing/memory-picker-port";
import { procedureDouble } from "@/testing/orpc-client";
import { testCapProvider } from "@/testing/records";
import { testCaseId } from "@watchdog/domain/schemas/testing";

vi.mock("@/lib/orpc-client", async () =>
  (await import("@/testing/orpc-client")).orpcClientModuleDouble()
);

const getDeletionPolicyFn = procedureDouble("cases.deletionPolicy");

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => vi.fn(),
  Link: ({ children, ...props }: { children: React.ReactNode }) => (
    <a {...props}>{children}</a>
  ),
}));

vi.mock("@/domains/jobs/components/cap-capability-select", () => ({
  CapCapabilitySelect: ({
    caps,
    value,
    onValueChange,
    disabled,
  }: {
    caps: readonly CapListItem[];
    value: string;
    onValueChange: (id: string) => void;
    disabled?: boolean;
  }) => (
    <select
      aria-label="Capability"
      disabled={disabled}
      value={value}
      onChange={(event) => {
        onValueChange(event.target.value);
      }}
    >
      <option value="">Select Cap…</option>
      {caps.map((cap) => (
        <option key={cap.id} value={cap.id}>
          {cap.title}
        </option>
      ))}
    </select>
  ),
}));

vi.mock("@/shared/ui/fields/entity-combobox", () => ({
  EntityCombobox: () => null,
}));

const CASE_EGRESS = {
  id: testCaseId(1),
  slug: "alpha",
  allowedEgress: [
    "local",
    "target",
    "public_lookup",
    "account_lookup",
    "model",
  ],
} satisfies CaseEgress;

const CAPS: CapListItem[] = [
  {
    id: "network.dns.lookup",
    version: "1",
    provider: testCapProvider,
    title: "DNS lookup",
    egress: ["local"],
    contacts: [],
    kind: "collect",
    useCases: ["Passive"],
    consumes: [{ kind: "host" }],
    input: {},
    inputForm: {},
  },
  {
    id: "threat.virustotal.lookup",
    version: "1",
    provider: testCapProvider,
    title: "VirusTotal lookup",
    egress: ["account_lookup"],
    contacts: [],
    kind: "enrich",
    useCases: ["Active"],
    flags: ["needs_key"],
    consumes: [{ kind: "host" }],
    input: {},
    inputForm: {},
  },
];

/** The Caps the form's select offers (the page behind an open popover is hidden). */
function offeredCaps(): string[] {
  return within(
    screen.getByRole("combobox", { name: "Capability", hidden: true })
  )
    .getAllByRole("option", { hidden: true })
    .map((option) => option.textContent ?? "")
    .filter((text) => text !== "Select Cap…");
}

function render(ui: ReactElement) {
  return baseRender(ui, { wrapper: pickerTestWrapper() });
}

describe("JobCapRunForm", () => {
  it("renders cap filters and keeps Run disabled until input is ready", () => {
    render(
      <JobCapRunForm
        caps={CAPS}
        entityPort={emptyEntityPickerPort()}
        caseEgress={CASE_EGRESS}
        configuredCredentials={new Set()}
        onRunCap={vi.fn()}
      />
    );

    expect(
      screen.getByRole("form", { name: "Run capability" })
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Filters" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Run Capability" })
    ).toBeDisabled();
  });

  it("narrows the Caps from the standard Filters popover, with chips", async () => {
    const user = userEvent.setup();
    render(
      <JobCapRunForm
        caps={CAPS}
        entityPort={emptyEntityPickerPort()}
        caseEgress={CASE_EGRESS}
        configuredCredentials={new Set()}
        onRunCap={vi.fn()}
      />
    );
    expect(offeredCaps()).toEqual(["DNS lookup", "VirusTotal lookup"]);

    await user.click(screen.getByRole("button", { name: /^Filters/ }));
    // Kind is the first declared filter.
    await user.click(await screen.findByRole("button", { name: "Add filter" }));
    await user.click(screen.getByRole("combobox", { name: "Kind values" }));
    await user.click(await screen.findByRole("option", { name: "Enrich" }));

    expect(offeredCaps()).toEqual(["VirusTotal lookup"]);
    expect(
      screen.getByRole("group", { name: "Active filters", hidden: true })
    ).toHaveTextContent("Kind: Enrich");
    expect(
      screen.getByRole("button", { name: "Filters, 1 active", hidden: true })
    ).toBeInTheDocument();
  });

  it("filters by the Cap's category and by Needs key", async () => {
    const user = userEvent.setup();
    render(
      <JobCapRunForm
        caps={CAPS}
        entityPort={emptyEntityPickerPort()}
        caseEgress={CASE_EGRESS}
        configuredCredentials={new Set()}
        onRunCap={vi.fn()}
      />
    );

    await user.click(screen.getByRole("button", { name: /^Filters/ }));
    // One row per filter, in declaration order: Kind, Category, Intent, Needs key.
    const addFilter = async () => {
      await user.click(
        await screen.findByRole("button", { name: "Add filter" })
      );
    };
    await addFilter();
    await addFilter();
    await addFilter();
    await addFilter();
    // The switch first: the Category's open option list would hide the rows behind it.
    await user.click(screen.getByRole("switch", { name: "Needs key only" }));
    expect(offeredCaps()).toEqual(["VirusTotal lookup"]);

    await user.click(screen.getByRole("combobox", { name: "Category values" }));
    await user.click(await screen.findByRole("option", { name: "Network" }));
    // Network has no keyed Cap: nothing is offered, and the Run button stays off.
    expect(offeredCaps()).toEqual([]);
  });

  it("submits selected cap input through onRunCap", async () => {
    const onRunCap = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();

    render(
      <JobCapRunForm
        caps={CAPS}
        entityPort={emptyEntityPickerPort()}
        caseEgress={CASE_EGRESS}
        configuredCredentials={new Set()}
        onRunCap={onRunCap}
      />
    );

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Capability" }),
      "network.dns.lookup"
    );
    await user.type(screen.getByLabelText("Capability host"), "mailhost.test");
    await user.click(screen.getByRole("button", { name: "Run Capability" }));

    expect(onRunCap).toHaveBeenCalledWith({
      capabilityId: "network.dns.lookup",
      runInput: "mailhost.test",
      entityId: "",
    });
  });

  it("opens prefilled with a finished Job's Cap and input, ready to run", async () => {
    const onRunCap = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();

    render(
      <JobCapRunForm
        caps={CAPS}
        entityPort={emptyEntityPickerPort()}
        caseEgress={CASE_EGRESS}
        configuredCredentials={new Set()}
        onRunCap={onRunCap}
        prefill={{
          capabilityId: "network.dns.lookup",
          runInput: "mailhost.test",
          entityId: "",
        }}
      />
    );

    expect(screen.getByRole("combobox", { name: "Capability" })).toHaveValue(
      "network.dns.lookup"
    );
    expect(screen.getByLabelText("Capability host")).toHaveValue(
      "mailhost.test"
    );

    await user.clear(screen.getByLabelText("Capability host"));
    await user.type(screen.getByLabelText("Capability host"), "fixed.test");
    await user.click(screen.getByRole("button", { name: "Run Capability" }));

    expect(onRunCap).toHaveBeenCalledWith({
      capabilityId: "network.dns.lookup",
      runInput: "fixed.test",
      entityId: "",
    });
  });

  it("keeps the prefilled Cap when its input reads as a kind the Cap does not consume", () => {
    const ipOnly: CapListItem = {
      id: "network.ip.lookup",
      version: "1",
      provider: testCapProvider,
      title: "IP lookup",
      egress: ["local"],
      contacts: [],
      kind: "collect",
      useCases: ["Passive"],
      consumes: [{ kind: "ip" }],
      input: {},
      inputForm: {},
    };

    render(
      <JobCapRunForm
        caps={[...CAPS, ipOnly]}
        entityPort={emptyEntityPickerPort()}
        caseEgress={CASE_EGRESS}
        configuredCredentials={new Set()}
        onRunCap={vi.fn()}
        prefill={{
          capabilityId: "network.ip.lookup",
          runInput: "mailhost.test",
          entityId: "",
        }}
      />
    );

    expect(screen.getByRole("combobox", { name: "Capability" })).toHaveValue(
      "network.ip.lookup"
    );
  });

  it("blocks a Cap whose egress the Case does not allow, naming where it would go", async () => {
    getDeletionPolicyFn.mockResolvedValue({
      restoreWindowDays: 30,
      cancellableJobs: 0,
      canIncludeBreachCredentials: false,
      canManage: true,
    });
    const onRunCap = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    const shodan: CapListItem = {
      id: "network.shodan.lookup",
      version: "1",
      provider: testCapProvider,
      title: "Shodan lookup",
      egress: ["account_lookup"],
      contacts: [{ kind: "provider", host: "api.shodan.io", access: "keyed" }],
      kind: "collect",
      consumes: [{ kind: "ip" }],
      input: {},
      inputForm: {},
    };

    render(
      <QueryClientProvider client={new QueryClient()}>
        <JobCapRunForm
          caps={[shodan]}
          entityPort={emptyEntityPickerPort()}
          caseEgress={{ ...CASE_EGRESS, allowedEgress: ["local", "target"] }}
          configuredCredentials={new Set()}
          onRunCap={onRunCap}
          prefill={{
            capabilityId: shodan.id,
            runInput: "9.9.9.9",
            entityId: "",
          }}
        />
      </QueryClientProvider>
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /does not allow Account lookups.*would contact api\.shodan\.io/
    );
    expect(
      await screen.findByRole("button", { name: "Allow Account lookups" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Run Capability" })
    ).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Run Capability" }));
    expect(onRunCap).not.toHaveBeenCalled();
  });

  it("shows run errors from the parent", () => {
    render(
      <JobCapRunForm
        caps={CAPS}
        entityPort={emptyEntityPickerPort()}
        caseEgress={CASE_EGRESS}
        configuredCredentials={new Set()}
        runError="Cap run failed"
        onRunCap={vi.fn()}
      />
    );

    expect(screen.getByText("Cap run failed")).toBeInTheDocument();
  });
});
