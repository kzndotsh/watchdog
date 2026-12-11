import { useState } from "react";

import { useEntityNameMatches } from "@/domains/entities/hooks/use-entity-name-matches";
import {
  effectiveMapping,
  mappingOptions,
  mergeRowOverride,
  overlayServerErrors,
  type BulkAddIdentifiersStage,
} from "@/domains/entities/lib/bulk-add-paste-state";
import { cellForTarget } from "@/domains/entities/lib/match-paste-entity";
import {
  applyIdentifierPasteRowOverrides,
  identifierPasteRowKey,
  isIdentifierPasteRowImportable,
  parseIdentifierPasteTable,
  resolveIdentifierPasteRows,
  type IdentifierPasteEntity,
  type IdentifierPasteRow,
  type IdentifierPasteRowOverride,
  type IdentifierPasteTarget,
} from "@/domains/entities/lib/parse-identifier-paste";
import type { EntityOption } from "@/shared/ui/fields/entity-combobox";

export function useBulkAddIdentifiersPaste({
  caseId,
  lockEntity = null,
}: {
  caseId: string;
  lockEntity?: IdentifierPasteEntity | null;
}) {
  const [stage, setStage] = useState<BulkAddIdentifiersStage>("paste");
  const [paste, setPaste] = useState("");
  const [userMapping, setUserMapping] = useState<
    IdentifierPasteTarget[] | null
  >(null);
  const [defaultEntityId, setDefaultEntityId] = useState(lockEntity?.id ?? "");
  const [defaultPlatform, setDefaultPlatform] = useState("");
  const [rowOverrides, setRowOverrides] = useState<
    Map<string, IdentifierPasteRowOverride>
  >(() => new Map());
  const [serverErrors, setServerErrors] = useState<Map<string, string>>(
    () => new Map()
  );

  const [pickedEntities, setPickedEntities] = useState<
    ReadonlyMap<string, EntityOption>
  >(() => new Map());

  function resetForm() {
    setPickedEntities(new Map());
    setStage("paste");
    setPaste("");
    setUserMapping(null);
    setDefaultEntityId(lockEntity?.id ?? "");
    setDefaultPlatform("");
    setRowOverrides(new Map());
    setServerErrors(new Map());
  }

  function clearPasteDerivedState() {
    setUserMapping(null);
    setRowOverrides(new Map());
    setServerErrors(new Map());
  }

  function setPasteText(next: string) {
    setPaste(next);
    clearPasteDerivedState();
  }

  const table = parseIdentifierPasteTable(paste);
  const suggested = table.suggestedMapping;
  const base =
    userMapping !== null && userMapping.length === suggested.length
      ? userMapping
      : suggested;
  const mapping = effectiveMapping(base, lockEntity !== null);

  // The Entities the rows can name: the server's matches for the pasted Entity column's names
  // (the map stage only), plus every Entity the user picked, a default or a row's.
  const pickEntity = (entity: EntityOption | null) => {
    if (entity === null) return;
    setPickedEntities((prev) => new Map(prev).set(entity.id, entity));
  };
  const pastedNames =
    lockEntity !== null || !mapping.includes("entity")
      ? []
      : [
          ...new Set(
            table.cells
              .map((row) => cellForTarget(row, mapping, "entity").trim())
              .filter((name) => name !== "")
          ),
        ];
  const matches = useEntityNameMatches(
    caseId,
    pastedNames,
    stage === "map" && lockEntity === null
  );

  const byId = new Map<string, IdentifierPasteEntity>();
  for (const entity of [...matches.entities, ...pickedEntities.values()]) {
    byId.set(entity.id, {
      id: entity.id,
      name: entity.name,
      slug: entity.slug ?? "",
    });
  }
  const pasteEntities: IdentifierPasteEntity[] = [...byId.values()];

  const baseRows = resolveIdentifierPasteRows({
    table,
    mapping,
    defaults: {
      entityId: lockEntity?.id ?? defaultEntityId,
      type: null,
      platform: defaultPlatform,
    },
    entities: pasteEntities,
    lockEntity,
  });

  const rows = overlayServerErrors(
    applyIdentifierPasteRowOverrides(baseRows, rowOverrides, pasteEntities),
    serverErrors
  );

  function setRowPatch(
    row: IdentifierPasteRow,
    patch: IdentifierPasteRowOverride
  ) {
    const key = identifierPasteRowKey(row);
    const base = baseRows.find((r) => identifierPasteRowKey(r) === key);
    setRowOverrides((prev) => {
      const next = new Map(prev);
      const merged = mergeRowOverride(base, prev.get(key), patch);
      if (merged === null) next.delete(key);
      else next.set(key, merged);
      return next;
    });
  }

  function setColumnMapping(index: number, target: IdentifierPasteTarget) {
    setUserMapping((prev) => {
      const base =
        prev !== null && prev.length === mapping.length ? prev : mapping;
      const next = [...base];
      next[index] = target;
      return next;
    });
  }

  function retainFailedImport(args: {
    paste: string;
    serverErrors: Map<string, string>;
  }) {
    setPaste(args.paste);
    setRowOverrides(new Map());
    setServerErrors(args.serverErrors);
  }

  const validRows = rows.filter(isIdentifierPasteRowImportable);
  const showPlatform =
    mapping.includes("handle") || rows.some((row) => row.type === "handle");
  const fieldOptions = mappingOptions(lockEntity !== null);
  const canContinue = table.columnLabels.length > 0;

  return {
    stage,
    setStage,
    paste,
    setPasteText,
    table,
    mapping,
    rows,
    validRows,
    showPlatform,
    canContinue,
    pickEntity,
    isMatchingEntities: matches.isPending,
    entityMatchError: matches.hasError,
    retryEntityMatches: matches.retry,
    defaultEntityId,
    setDefaultEntityId,
    defaultPlatform,
    setDefaultPlatform,
    fieldOptions,
    setColumnMapping,
    setRowPatch,
    resetForm,
    retainFailedImport,
  };
}
