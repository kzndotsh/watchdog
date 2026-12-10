import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useLayoutEffect } from "react";
import { describe, expect, it, vi } from "vitest";

import type { TaskRecord } from "@/domains/tasks/types";
import { testCaseId } from "@watchdog/domain/schemas/testing";
import { testId } from "@watchdog/domain/test-kit";

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

vi.stubGlobal("ResizeObserver", ResizeObserverMock);

// The Entity field searches the Case's Entities on the server (#559); this stands in for it.
const offeredEntities = vi.hoisted(() => [
  // testId(30), the TASK's Entity (vi.hoisted runs before the imports).
  { id: "11111111-1111-4111-8111-00000000001e", name: "Target Alpha" },
]);

vi.mock("@/shared/ui/fields/searched-entity-combobox", () => ({
  SearchedEntityCombobox: ({
    value,
    onValueChange,
    "aria-label": ariaLabel,
  }: {
    value: string;
    onValueChange: (id: string) => void;
    "aria-label"?: string;
  }) => (
    <select
      aria-label={ariaLabel}
      value={value}
      onChange={(event) => {
        onValueChange(event.target.value);
      }}
    >
      <option value="">No entity</option>
      {offeredEntities.map((entity) => (
        <option key={entity.id} value={entity.id}>
          {entity.name}
        </option>
      ))}
    </select>
  ),
}));

/** The status the select showed on each committed render. */
const committedStatuses = vi.hoisted(() => [] as string[]);

vi.mock("@/shared/ui/fields/field-select", () => ({
  FieldSelect: ({
    value,
    options,
    onValueChange,
    "aria-label": ariaLabel,
  }: {
    value: string;
    options: { value: string; label: string }[];
    onValueChange: (value: string) => void;
    "aria-label"?: string;
  }) => {
    useLayoutEffect(() => {
      if (ariaLabel === "Task status") committedStatuses.push(value);
    });
    return (
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(event) => {
          onValueChange(event.target.value);
        }}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  },
}));

import { TaskFormDialog } from "@/domains/tasks/components/task-form-dialog";

const TASK: TaskRecord = {
  id: testId(20),
  caseId: testCaseId(10),
  entityId: testId(30),
  title: "Verify alias",
  description: "Check registration",
  status: "in_progress",
  priority: "high",
  dueDate: "2026-02-01T00:00:00.000Z",
  position: 0,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("TaskFormDialog", () => {
  it("creates a task from the new-task dialog", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(
      <TaskFormDialog
        mode="create"
        open
        onOpenChange={vi.fn()}
        caseId={testCaseId(1)}
        onSubmit={onSubmit}
      />
    );

    expect(
      screen.getByRole("heading", { name: "New task" })
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Task title"), {
      target: { value: "New follow up" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "New follow up",
          status: "backlog",
        })
      );
    });
  });

  it("edits an existing task and supports delete", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const onDelete = vi.fn().mockResolvedValue(undefined);

    render(
      <TaskFormDialog
        mode="edit"
        open
        onOpenChange={vi.fn()}
        caseId={testCaseId(1)}
        task={TASK}
        onSubmit={onSubmit}
        onDelete={onDelete}
        error="Save failed"
      />
    );

    expect(
      screen.getByRole("heading", { name: "Edit task" })
    ).toBeInTheDocument();
    expect(screen.getByDisplayValue("Verify alias")).toBeInTheDocument();
    expect(screen.getByText("Save failed")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Task title"), {
      target: { value: "Updated title" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ title: "Updated title" })
      );
      expect(onDelete).toHaveBeenCalledTimes(1);
    });
  });

  const OTHER_TASK: TaskRecord = {
    ...TASK,
    id: testId(21),
    title: "Chase invoice",
    description: "Ask accounts",
    status: "done",
  };

  it("shows the other task when the edited task switches, with no flash of the old one", () => {
    const edit = (task: TaskRecord) => (
      <TaskFormDialog
        mode="edit"
        open
        onOpenChange={vi.fn()}
        caseId={testCaseId(1)}
        task={task}
        onSubmit={vi.fn()}
      />
    );
    const view = render(edit(TASK));
    expect(screen.getByLabelText("Task title")).toHaveValue("Verify alias");
    committedStatuses.length = 0;

    view.rerender(edit(OTHER_TASK));

    expect(screen.getByLabelText("Task title")).toHaveValue("Chase invoice");
    expect(screen.getByLabelText("Task description")).toHaveValue(
      "Ask accounts"
    );
    expect(committedStatuses.length).toBeGreaterThan(0);
    expect(new Set(committedStatuses)).toEqual(new Set(["done"]));
  });

  it("starts from the column's status when New task is opened from another column", () => {
    const create = (defaultStatus: "backlog" | "done") => (
      <TaskFormDialog
        mode="create"
        open
        onOpenChange={vi.fn()}
        caseId={testCaseId(1)}
        defaultStatus={defaultStatus}
        onSubmit={vi.fn()}
      />
    );
    const view = render(create("backlog"));
    committedStatuses.length = 0;

    view.rerender(create("done"));

    expect(new Set(committedStatuses)).toEqual(new Set(["done"]));
  });

  it("keeps what is typed when the parent re-renders with a new onSubmit", () => {
    const create = () => (
      <TaskFormDialog
        mode="create"
        open
        onOpenChange={vi.fn()}
        caseId={testCaseId(1)}
        onSubmit={vi.fn()}
      />
    );
    const view = render(create());
    fireEvent.change(screen.getByLabelText("Task title"), {
      target: { value: "Half typed" },
    });

    view.rerender(create());

    expect(screen.getByLabelText("Task title")).toHaveValue("Half typed");
  });

  it("drops unsaved edits when the dialog is closed and opened again", async () => {
    const dialog = (open: boolean) => (
      <TaskFormDialog
        mode="create"
        open={open}
        onOpenChange={vi.fn()}
        caseId={testCaseId(1)}
        onSubmit={vi.fn()}
      />
    );
    const view = render(dialog(true));
    fireEvent.change(screen.getByLabelText("Task title"), {
      target: { value: "Scratch" },
    });

    view.rerender(dialog(false));
    await waitFor(() => {
      expect(screen.queryByLabelText("Task title")).not.toBeInTheDocument();
    });
    view.rerender(dialog(true));

    expect(screen.getByLabelText("Task title")).toHaveValue("");
  });
});
