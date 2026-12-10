import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { EntityOption } from "@/shared/ui/fields/entity-combobox";
import { entityMatchesQuery } from "@/shared/ui/fields/entity-match";
import { SearchedEntityCombobox } from "@/shared/ui/fields/searched-entity-combobox";
import {
  memoryPickerPort,
  pickerTestWrapper,
} from "@/testing/memory-picker-port";
import { testId } from "@watchdog/domain/test-kit";

const ALICE = {
  id: testId(1),
  name: "Alice",
  kind: "person" as const,
  slug: "alice",
};
const ACME = {
  id: testId(2),
  name: "Acme Corp",
  kind: "org" as const,
  slug: "acme",
};
const ZED = {
  id: testId(3),
  name: "Zed Host",
  kind: "infra" as const,
  slug: "zed",
};

function setup(value = "", excludeIds: string[] = []) {
  const fake = memoryPickerPort<EntityOption>([ALICE, ACME, ZED], {
    matches: (row, q) => entityMatchesQuery(row, q),
    limit: 2,
  });
  const onValueChange = vi.fn();
  const onEntityChange = vi.fn();
  render(
    <SearchedEntityCombobox
      port={fake.port}
      value={value}
      onValueChange={onValueChange}
      onEntityChange={onEntityChange}
      excludeIds={excludeIds}
      aria-label="Entity"
    />,
    { wrapper: pickerTestWrapper() }
  );
  return { ...fake, onValueChange, onEntityChange, user: userEvent.setup() };
}

describe("SearchedEntityCombobox", () => {
  it("offers one page of recent Entities, then searches on the server", async () => {
    const { user, search, onValueChange, onEntityChange } = setup();
    const box = screen.getByRole("combobox", { name: "Entity" });

    await user.click(box);
    expect(
      await screen.findByRole("option", { name: "Alice" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: "Zed Host" })
    ).not.toBeInTheDocument();
    expect(search).toHaveBeenCalledWith(null);

    await user.paste("zed");
    await user.click(await screen.findByRole("option", { name: "Zed Host" }));
    expect(search).toHaveBeenCalledWith("zed");
    expect(onValueChange).toHaveBeenCalledWith(ZED.id);
    expect(onEntityChange).toHaveBeenCalledWith(ZED);
  });

  it("titles its value by id when the value is not on the page", async () => {
    const { byIds } = setup(ZED.id);
    expect(
      await screen.findByDisplayValue("Zed Host", undefined, { timeout: 1000 })
    ).toBeInTheDocument();
    expect(byIds).toHaveBeenCalledWith([ZED.id]);
  });

  it("never offers an excluded Entity", async () => {
    const { user } = setup("", [ALICE.id]);
    await user.click(screen.getByRole("combobox", { name: "Entity" }));
    expect(
      await screen.findByRole("option", { name: "Acme Corp" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: "Alice" })
    ).not.toBeInTheDocument();
  });

  it("keeps the typed text and its search when a form update rebuilds an equal port", async () => {
    const fake = memoryPickerPort<EntityOption>([ALICE, ACME, ZED], {
      matches: (row, q) => entityMatchesQuery(row, q),
      limit: 2,
    });
    const user = userEvent.setup();
    const wrapper = pickerTestWrapper();
    // A parent that builds the port inline (a form render prop): a new object every render.
    const field = (disabled: boolean) => (
      <SearchedEntityCombobox
        port={{ ...fake.port }}
        value=""
        onValueChange={vi.fn()}
        disabled={disabled}
        aria-label="Entity"
      />
    );
    const view = render(field(false), { wrapper });
    const box = screen.getByRole("combobox", { name: "Entity" });
    await user.click(box);
    await user.paste("zed");
    expect(
      await screen.findByRole("option", { name: "Zed Host" })
    ).toBeInTheDocument();
    const asked = fake.search.mock.calls.length;

    // Another field of the form changes: the parent re-renders with a new, equal port.
    view.rerender(field(false));
    view.rerender(field(false));

    expect(box).toHaveValue("zed");
    expect(
      screen.getByRole("option", { name: "Zed Host" })
    ).toBeInTheDocument();
    expect(fake.search).toHaveBeenCalledTimes(asked);
    expect(fake.search).toHaveBeenLastCalledWith("zed");
  });
});
