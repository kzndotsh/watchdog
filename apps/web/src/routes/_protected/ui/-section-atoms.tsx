import { useMemo, useState } from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "#ui/components/dropdown-menu";
import { FieldError } from "#ui/components/field";
import {
  CONTROL_ATOMS,
  type AtomEntry,
} from "@/routes/_protected/ui/-atoms-controls";
import { GuideSection, Specimen } from "@/routes/_protected/ui/-guide-chrome";
import { DropdownActionItems } from "@/shared/ui/actions/dropdown-action-items";
import { RowActionsMenu } from "@/shared/ui/actions/row-actions-menu";
import { ActiveTabBody } from "@/shared/ui/detail/active-tab-body";
import { DetailEmpty } from "@/shared/ui/detail/detail-empty";
import { TimelineDot } from "@/shared/ui/detail/timeline-dot";
import { TimelineSpine } from "@/shared/ui/detail/timeline-spine";
import { ActorMention } from "@/shared/ui/display/actor-mention";
import { Chip } from "@/shared/ui/display/chip";
import { ClickableIdChip } from "@/shared/ui/display/clickable-id-chip";
import { EntityMention } from "@/shared/ui/display/entity-mention";
import { ExternalUrl } from "@/shared/ui/display/external-url";
import { IdChip } from "@/shared/ui/display/id-chip";
import { SectionLabel } from "@/shared/ui/display/section-label";
import { StatusDot } from "@/shared/ui/display/status-dot";
import { EmptyState } from "@/shared/ui/feedback/empty-state";
import { FetchErrorAlert } from "@/shared/ui/feedback/fetch-error-alert";
import { InlineLoading } from "@/shared/ui/feedback/inline-loading";
import { ComposerShell } from "@/shared/ui/fields/composer-shell";
import { ConfidenceSelect } from "@/shared/ui/fields/confidence-select";
import { EntityCombobox } from "@/shared/ui/fields/entity-combobox";
import { FieldSelect } from "@/shared/ui/fields/field-select";
import { FormInlineWarning } from "@/shared/ui/fields/form-inline-message";
import { SearchField } from "@/shared/ui/fields/search-field";
import { Button } from "@/shared/ui/primitives/button";
import { QueueHeader } from "@/shared/ui/queue/queue-header";
import { QueueRow } from "@/shared/ui/queue/queue-row";
import { QueueRowMeta } from "@/shared/ui/queue/queue-row-meta";
import { QueueRowTitle } from "@/shared/ui/queue/queue-row-title";
import { SplitView } from "@/shared/ui/queue/split-view";
import { RichTextEditor } from "@/shared/ui/rich-text";
import { QueueSkeleton } from "@/shared/ui/skeletons";
import { RelativeTime } from "@/shared/ui/time/relative-time";
import { Timestamp } from "@/shared/ui/time/timestamp";
import {
  ClaimClassBadge,
  ConfidenceBadge,
  KindBadge,
  PatchOpBadge,
  StatusBadge,
  StatusInk,
} from "@/shared/ui/vocab";
import { CONFIRMED_REQUIRES_EVIDENCE } from "@watchdog/domain/policy/confirmed-evidence";

const DEMO_EXTERNAL_HREF = ["https", "://example.com/evidence"].join("");
const SAMPLE_ID = "8680fa38-0c1d-4e2f-9a3b-595335c1d2e3";
const SAMPLE_SHA =
  "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";
const SAMPLE_AT = "2026-09-05T12:00:00.000Z";

const ATOM_CATALOG: AtomEntry[] = [
  ...CONTROL_ATOMS,
  {
    name: "IdChip",
    blurb: "Opaque ids/hashes — never .slice(0,N). Copyable = whole chip.",
    render: () => (
      <>
        <IdChip value={SAMPLE_ID} />
        <IdChip value={SAMPLE_ID} isCopyable />
        <IdChip value={SAMPLE_SHA} preset="sha256" isCopyable />
      </>
    ),
  },
  {
    name: "ClickableIdChip",
    blurb: "Preview affordance — eye glyph, opens evidence.",
    render: () => <ClickableIdChip value={SAMPLE_ID} />,
  },
  {
    name: "StatusDot",
    blurb: "Dense lifecycle color — StatusInk when the word sits beside it.",
    render: () => (
      <>
        <StatusDot status="succeeded" />
        <StatusDot status="running" shouldPulse />
        <StatusDot status="failed" />
        <StatusDot status="queued" />
      </>
    ),
  },
  {
    name: "StatusBadge",
    blurb: "Job / proposal / retract / identifier status text.",
    render: () => (
      <>
        <StatusBadge status="succeeded" />
        <StatusBadge status="running" />
        <StatusBadge status="pending" />
        <StatusBadge status="accepted" />
        <StatusBadge status="succeeded" size="md" />
      </>
    ),
  },
  {
    name: "StatusInk",
    blurb: "Status as colored type + dot — Detail strips, no pill.",
    render: () => (
      <>
        <StatusInk status="pending">unprocessed</StatusInk>
        <StatusInk status="succeeded" />
        <StatusInk status="running" shouldPulse />
      </>
    ),
  },
  {
    name: "Chip",
    blurb:
      "Outcome/tag pill — outline chrome, same shape as the vocab badges (optional tone).",
    render: () => (
      <>
        <Chip>From cache</Chip>
        <Chip>unattached</Chip>
        <Chip size="sm">agent</Chip>
        <StatusBadge status="succeeded" size="md" />
        <Chip>Evidence only</Chip>
      </>
    ),
  },
  {
    name: "ConfidenceBadge",
    blurb: "Graph confidence only — not job status.",
    render: () => (
      <>
        <ConfidenceBadge confidence="confirmed" />
        <ConfidenceBadge confidence="possible" />
        <ConfidenceBadge confidence="unverified" />
      </>
    ),
  },
  {
    name: "KindBadge",
    blurb: "Entity / evidence / identifier kinds.",
    render: () => (
      <>
        <KindBadge kind="person" />
        <KindBadge kind="org" />
        <KindBadge kind="infra" />
        <KindBadge kind="file" />
      </>
    ),
  },
  {
    name: "EntityMention",
    blurb:
      "Inline entity name — link when slug set. Kind glyph lives on KindBadge.",
    render: () => (
      <>
        <EntityMention name="Ada Lovelace" size="sm" />
        <EntityMention name="Acme Corp" slug="acme-corp" size="sm" />
        <EntityMention name="acme.com" slug="acme-com" size="sm" />
      </>
    ),
  },
  {
    name: "ActorMention",
    blurb: "Who acted — optional By prefix, AtSign glyph + handle, no chip.",
    render: () => (
      <>
        <ActorMention prefix="By" label="kaizen" />
        <ActorMention label="api-key:cli" />
        <ActorMention label="kaizen" size="sm" />
      </>
    ),
  },
  {
    name: "ClaimClassBadge",
    blurb: "Claim class — not KindBadge.",
    render: () => (
      <>
        {/* oxlint-disable-next-line shadcn/no-unknown-classes, shadcn/no-restyle -- claimClass is a vocab value, not a CSS class */}
        <ClaimClassBadge claimClass="observation" />
        {/* oxlint-disable-next-line shadcn/no-unknown-classes, shadcn/no-restyle -- claimClass is a vocab value, not a CSS class */}
        <ClaimClassBadge claimClass="allegation" />
      </>
    ),
  },
  {
    name: "PatchOpBadge",
    blurb: "Triage patch ops.",
    render: () => (
      <>
        <PatchOpBadge op="create" />
        <PatchOpBadge op="upsert" />
        <PatchOpBadge op="update" />
      </>
    ),
  },
  {
    name: "ConfidenceSelect",
    blurb: "CONTROL chrome (h-8) — options in, no I/O.",
    render: () => (
      <ConfidenceSelect
        value="possible"
        onChange={() => {
          /* fixture */
        }}
      />
    ),
  },
  {
    name: "EntityCombobox",
    blurb: "CONTROL chrome — parent owns fetch.",
    render: () => (
      <EntityCombobox
        entities={[
          { id: "e1", name: "Alice" },
          { id: "e2", name: "Bob" },
        ]}
        value="e1"
        onValueChange={() => {
          /* fixture */
        }}
      />
    ),
  },
  {
    name: "ExternalUrl",
    blurb: "External link + icon — not router Link.",
    render: () => <ExternalUrl href={DEMO_EXTERNAL_HREF} />,
  },
  {
    name: "SearchField",
    blurb: "CONTROL chrome — filters/toolbars.",
    render: () => (
      <SearchField
        value=""
        onValueChange={() => {
          /* fixture */
        }}
        aria-label="Atom catalog search demo"
        placeholder="Search…"
      />
    ),
  },
  {
    name: "FieldSelect",
    blurb: "CONTROL Select — string options; no native select.",
    render: () => (
      <FieldSelect
        value="collect"
        onValueChange={() => {
          /* fixture */
        }}
        aria-label="Kind filter demo"
        options={[
          { value: "", label: "All kinds" },
          { value: "collect", label: "Collect" },
          { value: "enrich", label: "Enrich" },
        ]}
      />
    ),
  },
  {
    name: "SectionLabel",
    blurb: "Small meta caption — normal case; not page headings.",
    render: () => <SectionLabel>Meta label</SectionLabel>,
  },
  {
    name: "RelativeTime",
    blurb: "Relative instant with absolute tooltip.",
    render: () => <RelativeTime value={SAMPLE_AT} />,
  },
  {
    name: "RichTextEditor",
    blurb:
      "Plate Markdown editor — dossier Summary/Notes SoT is a markdown string.",
    render: () => (
      <RichTextEditor
        value={"**BLUF** — sample marks and a list:\n\n- lead\n- follow-up"}
        onChange={() => {
          /* fixture */
        }}
        placeholder="Write…"
        className="w-full max-w-md"
      />
    ),
  },
  {
    name: "Timestamp",
    blurb: "Instant wrapper with tooltip.",
    render: () => (
      <Timestamp value={SAMPLE_AT}>
        {new Date(SAMPLE_AT).toLocaleString()}
      </Timestamp>
    ),
  },
  {
    name: "FormInlineWarning",
    blurb: "Soft confirm / evidence hints.",
    render: () => (
      <FormInlineWarning>{CONFIRMED_REQUIRES_EVIDENCE}</FormInlineWarning>
    ),
  },
  {
    name: "ComposerShell",
    blurb: "Muted bordered add/edit surface.",
    render: () => (
      <ComposerShell className="max-w-sm">
        <FieldError>Example composer body</FieldError>
      </ComposerShell>
    ),
  },
  {
    name: "RowActionsMenu",
    blurb: "Hover-reveal row menu — parent needs group; prefer actions=.",
    render: () => (
      <div className="group flex items-center gap-2">
        <span className="text-sm">Row</span>
        <RowActionsMenu
          label="Row actions"
          actions={[
            {
              id: "edit",
              label: "Edit",
              group: "target",
              run: () => {
                /* specimen */
              },
            },
            {
              id: "delete",
              label: "Delete",
              group: "target",
              isDestructive: true,
              run: () => {
                /* specimen */
              },
            },
          ]}
        />
      </div>
    ),
  },
  {
    name: "DropdownActionItems",
    blurb: "AppAction[] → menu items (shared with ContextMenu).",
    render: () => (
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button type="button" size="sm" variant="outline" />}
        >
          Open
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownActionItems
            actions={[
              {
                id: "copy",
                label: "Copy link",
                group: "target",
                run: () => {
                  /* specimen */
                },
              },
              {
                id: "delete",
                label: "Delete",
                group: "target",
                isDestructive: true,
                run: () => {
                  /* specimen */
                },
              },
            ]}
          />
        </DropdownMenuContent>
      </DropdownMenu>
    ),
  },
  {
    name: "TimelineSpine",
    blurb:
      "Vertical spine (ml-2 pl-4) + TimelineDot: one offset, sm and md dots centre on the line.",
    render: () => (
      <TimelineSpine className="ml-2 pl-4">
        <div className="relative pb-3">
          <TimelineDot className="bg-foreground" />
          <span className="text-muted-foreground text-sm leading-normal">
            Milestone (sm)
          </span>
        </div>
        <div className="relative">
          <TimelineDot
            size="md"
            className="bg-background border-line-strong border-2"
          />
          <span className="text-muted-foreground text-sm leading-normal">
            Open question (md)
          </span>
        </div>
      </TimelineSpine>
    ),
  },
  {
    name: "InlineLoading",
    blurb: "Region wait — not page skeleton.",
    render: () => <InlineLoading label="Loading…" />,
  },
  {
    name: "ActiveTabBody",
    blurb: "Tab gate — inactive null; pending skeleton.",
    render: () => (
      <div className="border-border w-full max-w-sm space-y-2 rounded-md border p-3">
        <ActiveTabBody isActive isPending pendingSections={1}>
          <p className="text-xs">Hidden when pending</p>
        </ActiveTabBody>
        <ActiveTabBody isActive>
          <p className="text-sm leading-normal">Active tab body</p>
        </ActiveTabBody>
      </div>
    ),
  },
  {
    name: "QueueSkeleton",
    blurb: "Data-slot skeleton rows.",
    render: () => (
      <div className="border-border w-full max-w-sm overflow-hidden rounded-md border">
        <QueueSkeleton rows={3} />
      </div>
    ),
  },
  {
    name: "FetchErrorAlert",
    blurb: "Load failures — not field validation.",
    render: () => <FetchErrorAlert error="Fixture load failed." />,
  },
  {
    name: "EmptyState",
    blurb: "blank-slate / no-results / cleared — dashed outline.",
    render: () => (
      <EmptyState
        intent="blank-slate"
        items="jobs"
        description="Run a Capability to populate."
        className="w-full max-w-sm"
      />
    ),
  },
  {
    name: "DetailEmpty",
    blurb: "Select-none Detail only — not loading.",
    render: () => (
      <DetailEmpty
        title="Select a job"
        description="Choose a run from the queue."
        className="h-36 w-full max-w-sm"
      />
    ),
  },
  {
    name: "QueueHeader",
    blurb: "Queue column title + count.",
    render: () => (
      <div className="border-border w-full max-w-sm overflow-hidden rounded-md border">
        <QueueHeader label="Queue" count={4} />
      </div>
    ),
  },
  {
    name: "QueueRow",
    blurb: "Homogeneous work-list hit target.",
    render: () => (
      <div className="border-border w-full max-w-sm overflow-hidden rounded-md border">
        <QueueRow
          isSelected
          isLive
          className="py-2"
          trailing={<StatusDot status="running" shouldPulse />}
        >
          <QueueRowTitle>network.dns.lookup</QueueRowTitle>
          <QueueRowMeta>
            <RelativeTime value={SAMPLE_AT} />
            <span aria-hidden>·</span>
            <IdChip value={SAMPLE_ID} className="opacity-80" />
          </QueueRowMeta>
        </QueueRow>
      </div>
    ),
  },
  {
    name: "SplitView",
    blurb: "Queue | Detail resizable split.",
    render: () => (
      <div className="border-border h-28 w-full max-w-md overflow-hidden rounded-md border">
        <SplitView
          groupId="ui-atom-split"
          list={
            <aside className="flex h-full min-h-0 flex-col p-2">
              <span className="text-2xs text-muted-foreground font-mono">
                Queue
              </span>
            </aside>
          }
          detail={
            <div className="flex h-full min-h-0 flex-col p-2">
              <span className="text-2xs text-muted-foreground font-mono">
                Detail
              </span>
            </div>
          }
        />
      </div>
    ),
  },
];

export function AtomsSection() {
  const [filter, setFilter] = useState("");

  const visible = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return ATOM_CATALOG;
    return ATOM_CATALOG.filter((a) => a.name.toLowerCase().includes(q));
  }, [filter]);

  return (
    <GuideSection
      id="atoms"
      title="Atoms"
      blurb="Hand-owned Watchdog primitives required on /ui. Prefer these over freestyle chips, raw enums, or .slice ids."
    >
      <SearchField
        value={filter}
        onValueChange={setFilter}
        aria-label="Filter atoms"
        placeholder="Filter atoms…"
      />
      <div className="grid gap-3 md:grid-cols-2">
        {visible.map((atom) => (
          <Specimen key={atom.name} label={atom.name} blurb={atom.blurb}>
            {atom.render()}
          </Specimen>
        ))}
        {visible.length === 0 ? (
          <p className="text-muted-foreground text-sm md:col-span-2">
            No atoms match “{filter.trim()}”.
          </p>
        ) : null}
      </div>
    </GuideSection>
  );
}
