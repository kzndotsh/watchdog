import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { QueueRow } from "@/shared/ui/queue/queue-row";
import { QueueRowInstantMeta } from "@/shared/ui/queue/queue-row-instant-meta";
import { QueueRowMeta } from "@/shared/ui/queue/queue-row-meta";
import { QueueRowTitle } from "@/shared/ui/queue/queue-row-title";

describe("QueueRow", () => {
  it("renders row chrome and instant meta helpers", () => {
    render(
      <QueueRow
        isSelected
        isLive
        leading={<span>L</span>}
        trailing={<span>T</span>}
      >
        <QueueRowTitle>Job run</QueueRowTitle>
        <QueueRowMeta>Queued</QueueRowMeta>
      </QueueRow>
    );

    const row = screen.getByRole("option");
    expect(row).toHaveAttribute("data-selected");
    expect(row).toHaveAttribute("data-live");
    expect(screen.getByText("Job run")).toBeInTheDocument();
    expect(screen.getByText("Queued")).toBeInTheDocument();
  });

  it("puts the summary on the meta line beside the time when one is given", () => {
    render(
      <QueueRowInstantMeta
        value="2026-01-15T12:00:00.000Z"
        summary="2 Claims"
      />
    );

    const meta = screen
      .getByText("2 Claims")
      .closest("[data-slot=queue-row-meta]");
    expect(meta?.querySelector("time")).not.toBeNull();
  });

  it("shows the time alone when there is no summary", () => {
    const { container } = render(
      <QueueRowInstantMeta value="2026-01-15T12:00:00.000Z" summary={null} />
    );

    expect(container.querySelector("time")).not.toBeNull();
    expect(screen.queryByText("·")).not.toBeInTheDocument();
  });
});
