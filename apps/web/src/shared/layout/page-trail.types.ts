import type { WORK_TO } from "@/config/nav";

export type TrailTo =
  | { to: "/" }
  | { to: "/cases" }
  | { to: "/cases/$caseSlug"; params: { caseSlug: string } }
  | { to: (typeof WORK_TO)[keyof typeof WORK_TO]; params: { caseSlug: string } }
  | { to: "/library"; search?: { cat: string } }
  | { to: "/settings" }
  | { to: "/ui" };

export type TrailItem = {
  id: string;
  label: string;
  href?: TrailTo;
};

/** Last-crumb ids that may show `PageHeader count`. */
export type CountOnTrailId =
  | "cases"
  | "claims"
  | "deleted-cases"
  | "entities"
  | "identifiers"
  | "library"
  | "tasks";

export type PageTrailInput = {
  pathname: string;
  /** Case named by `/cases/$caseSlug/...` (every Work screen and the Overview). */
  routeCase: { name: string; slug: string } | null;
  entity: { name: string; slug: string } | null;
  /** The Cap or Playbook named by `/library/caps/$capId` or `/library/playbooks/$playbookId`. */
  libraryEntry: { title: string } | null;
};
