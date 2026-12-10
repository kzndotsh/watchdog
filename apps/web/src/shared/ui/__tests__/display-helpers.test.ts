import { describe, expect, it } from "vitest";

import { formatOpaqueId } from "@/shared/ui/display/format-opaque-id";
import { groupItemsByDay } from "@/shared/ui/queue/group-by-day";
import { titleCase } from "@watchdog/domain/schemas/shared";

describe("shared display helpers", () => {
  it("groups items by day", () => {
    const buckets = groupItemsByDay(
      [{ at: "2026-01-01T10:00:00.000Z" }, { at: "2026-01-01T11:00:00.000Z" }],
      (row) => row.at
    );
    expect(buckets).toHaveLength(1);
    expect(buckets[0]?.items).toHaveLength(2);
  });

  it("formats opaque ids and title-cases acronyms", () => {
    expect(formatOpaqueId("abcdefghijklmnop", 4)).toBe("abcd…");
    expect(titleCase("network.dns.lookup")).toMatch(/DNS/);
  });
});
