import type { KeyboardEvent } from "react";

import { cn } from "@/lib/utils";
import {
  CONTROL_CELL_SHELL,
  CONTROL_HEIGHT,
} from "@/shared/ui/fields/control-chrome";
import { entityMatchesQuery } from "@/shared/ui/fields/entity-match";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/shared/ui/primitives/combobox";
import { EntityKindIcon } from "@/shared/ui/vocab";
import type { EntityKind } from "@watchdog/domain/schemas/shared";
import {
  entityDisplayLabel,
  trimmedOrUndefined,
} from "@watchdog/domain/schemas/shared";

export type EntityOption = {
  id: string;
  name: string;
  kind?: EntityKind;
  slug?: string;
};

type SelectOption = {
  value: string;
  label: string;
  kind?: EntityKind;
};

/** Server mode (`SearchedEntityCombobox`): the box's text searches on the server, nothing filters here. */
export type EntityComboboxSearch = {
  readonly onTextChange: (text: string) => void;
  readonly isPending: boolean;
  /** The value's record when it is not among `entities` (a by-ids read). */
  readonly selected?: EntityOption;
};

/**
 * The combobox items: the empty choice (when `emptyLabel` is given), then the entities. In
 * server mode the value's record leads when the page does not hold it, so its label shows.
 */
function selectOptions(
  entities: readonly EntityOption[],
  selected: EntityOption | undefined,
  value: string,
  emptyLabel: string | null
): SelectOption[] {
  const isMissing =
    selected !== undefined &&
    selected.id === value &&
    !entities.some((ent) => ent.id === value);
  const rows = isMissing ? [selected, ...entities] : entities;
  return [
    ...(emptyLabel === null ? [] : [{ value: "", label: emptyLabel }]),
    ...rows.map((ent) => ({
      value: ent.id,
      label: entityDisplayLabel({ name: ent.name, slug: ent.slug ?? "" }),
      kind: ent.kind,
    })),
  ];
}

/** The browser-side match for options the parent passed in (no server search). */
function browserFilter(
  entities: readonly EntityOption[],
  emptyLabel: string
): (item: SelectOption | null, query: string) => boolean {
  const byId = new Map(entities.map((ent) => [ent.id, ent]));
  return (item, query) => {
    if (!item || item.value === "") {
      const q = query.trim().toLowerCase();
      return q === "" || emptyLabel.toLowerCase().includes(q);
    }
    const entity = byId.get(item.value);
    return entity ? entityMatchesQuery(entity, query) : true;
  };
}

type EntityComboboxProps = {
  entities: readonly EntityOption[];
  search?: EntityComboboxSearch;
  value: string;
  onValueChange: (id: string) => void;
  emptyLabel?: string;
  placeholder?: string;
  shouldAllowEmpty?: boolean;
  /** Return null when there are no entities (Jobs attach). */
  shouldHideWhenEmpty?: boolean;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  /** Width density only — height matches CONTROL_HEIGHT either way. Ignored for `cell`. */
  size?: "default" | "sm";
  /** `cell` = ghost table-composer chrome (matches EditableSelectCell). */
  variant?: "default" | "cell";
  autoFocus?: boolean;
  /** Override clear (X). Default: shown when `shouldAllowEmpty` and a value is set. */
  shouldShowClear?: boolean;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
};

/**
 * Filterable entity picker. Domain chrome over Combobox — options are passed in
 * (parent owns fetch / case scoping). No I/O here.
 * Shares dense CONTROL_* chrome with SearchField / Select.
 */
export function EntityCombobox({
  entities,
  search,
  value,
  onValueChange,
  emptyLabel = "No entity",
  placeholder,
  shouldAllowEmpty = true,
  shouldHideWhenEmpty = false,
  disabled = false,
  className,
  "aria-label": ariaLabel = "Entity",
  "aria-invalid": ariaInvalid,
  size = "default",
  variant = "default",
  autoFocus = false,
  shouldShowClear,
  onKeyDown,
}: EntityComboboxProps) {
  if (shouldHideWhenEmpty && entities.length === 0) {
    return null;
  }

  const scopedValue = trimmedOrUndefined(value) ?? "";
  const options = selectOptions(
    entities,
    search?.selected,
    scopedValue,
    shouldAllowEmpty ? emptyLabel : null
  );

  const selected =
    scopedValue === ""
      ? null
      : (options.find((o) => o.value === scopedValue) ?? null);

  return (
    <Combobox
      value={selected}
      items={options}
      itemToStringLabel={(opt) => opt.label}
      disabled={disabled}
      {...(search === undefined
        ? {}
        : {
            onInputValueChange: (text: string) => {
              search.onTextChange(text);
            },
          })}
      filter={search === undefined ? browserFilter(entities, emptyLabel) : null}
      onValueChange={(next, details) => {
        if (details.reason === "escape-key") {
          details.allowPropagation();
        }
        const resolved = next?.value ?? "";
        if (!shouldAllowEmpty && !next) return;
        onValueChange(resolved);
      }}
    >
      <ComboboxInput
        showTrigger
        showClear={
          shouldShowClear ?? (shouldAllowEmpty && Boolean(scopedValue))
        }
        aria-label={ariaLabel}
        aria-invalid={ariaInvalid}
        placeholder={placeholder ?? emptyLabel}
        autoFocus={autoFocus}
        onKeyDown={onKeyDown}
        className={cn(
          variant === "cell"
            ? CONTROL_CELL_SHELL
            : [
                CONTROL_HEIGHT,
                "shrink-0 [&_[data-slot=input-group-control]]:text-xs",
                size === "default" && "w-48",
                size === "sm" && "min-w-[10rem] flex-1",
              ],
          className
        )}
      />
      <ComboboxContent>
        <ComboboxEmpty>
          {search?.isPending === true ? "Searching…" : "No entities."}
        </ComboboxEmpty>
        <ComboboxList>
          {(opt: SelectOption) => (
            <ComboboxItem
              key={opt.value === "" ? "__empty" : opt.value}
              value={opt}
            >
              {opt.kind === undefined ? (
                opt.label
              ) : (
                <span className="inline-flex min-w-0 items-center gap-1.5">
                  <EntityKindIcon kind={opt.kind} size="sm" />
                  <span className="truncate">{opt.label}</span>
                </span>
              )}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
