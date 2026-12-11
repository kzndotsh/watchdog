/**
 * Proves the real `oxlint.config.ts` rejects `Object.defineProperty` on a browser global in
 * tests (`watchdog/no-test-global-define`). In a blinded agent eval (2026-12-11), 2 of 9
 * runs faked `navigator.clipboard` this way and never restored it. Probe files go into a
 * throwaway repo carrying the real config and plugin (helpers/oxlint-fixture.ts).
 */
import { beforeAll, describe, expect, it } from "vitest";

import {
  LINT_TIMEOUT_MS,
  findingsFor,
  oxlintFixtureFactory,
} from "./helpers/oxlint-fixture.ts";
import type { LintResult } from "./helpers/oxlint-fixture.ts";

const RULE = "watchdog/no-test-global-define";
const DIR = "apps/web/src/domains/probe/__tests__";

const lines = (...rows: string[]) => `${rows.join("\n")}\n`;

const FAIL: Record<string, string> = {
  "navigator.test.ts": lines(
    'Object.defineProperty(navigator, "clipboard", { value: {} });',
    "export {};"
  ),
  "member.test.ts": lines(
    'Object.defineProperty(window.history, "state", { value: 1 });',
    "export {};"
  ),
  "bracket.test.ts": lines(
    'Object.defineProperty(globalThis["navigator"], "clipboard", { value: {} });',
    "export {};"
  ),
  "bracket-callee.test.ts": lines(
    'Object["defineProperty"](navigator, "clipboard", { value: {} });',
    "export {};"
  ),
  "shadowed-elsewhere.test.ts": lines(
    "function fakeTab() {",
    "  const window = {};",
    "  return window;",
    "}",
    'Object.defineProperty(window, "opener", { value: null });',
    "export { fakeTab };"
  ),
  "global-this.test.ts": lines(
    'Object.defineProperty(globalThis.navigator, "onLine", { value: false });',
    "export {};"
  ),
};

/** 1-based line of the `defineProperty` call in each FAIL probe. */
const FAIL_LINE: Record<string, number> = {
  "navigator.test.ts": 1,
  "member.test.ts": 1,
  "bracket.test.ts": 1,
  "bracket-callee.test.ts": 1,
  "shadowed-elsewhere.test.ts": 5,
  "global-this.test.ts": 1,
};

const OK: Record<string, string> = {
  "local-window.test.ts": lines(
    'const frame = document.createElement("iframe");',
    "const window = frame.contentWindow;",
    'Object.defineProperty(window, "opener", { value: null });',
    "export {};"
  ),
  "parameter.test.ts": lines(
    "export function patch(navigator: object) {",
    '  Object.defineProperty(navigator, "x", { value: 1 });',
    "}"
  ),
  "destructured.test.ts": lines(
    "const { document } = { document: {} };",
    'Object.defineProperty(document, "x", { value: 1 });',
    "export {};"
  ),
  "local-object.test.ts": lines(
    "export function record(Object: { defineProperty: (...a: unknown[]) => void }) {",
    '  Object.defineProperty(navigator, "x", { value: 1 });',
    "}"
  ),
  "plain-object.test.ts": lines(
    "const target = {};",
    'Object.defineProperty(target, "x", { value: 1 });',
    "export {};"
  ),
};

const createFixture = oxlintFixtureFactory();

let result: LintResult;

beforeAll(() => {
  const fixture = createFixture();
  for (const [name, source] of Object.entries({ ...FAIL, ...OK })) {
    fixture.write(`${DIR}/${name}`, source);
  }
  fixture.write(
    "apps/web/src/shared/lib/prod.ts",
    lines('Object.defineProperty(navigator, "x", { value: 1 });', "export {};")
  );
  result = fixture.lint(["apps"]);
}, LINT_TIMEOUT_MS);

const hits = (file: string) => findingsFor(result, file, RULE);

describe("no-test-global-define", () => {
  it.each(Object.keys(FAIL))(
    "rejects %s on the defineProperty line",
    (name) => {
      const findings = hits(`${DIR}/${name}`);
      expect(findings).toHaveLength(1);
      expect(findings[0]?.line).toBe(FAIL_LINE[name]);
      expect(findings[0]?.message).toContain("vi.stubGlobal");
    }
  );

  it.each(Object.keys(OK))("allows %s", (name) => {
    expect(hits(`${DIR}/${name}`)).toHaveLength(0);
  });

  it("names the fix", () => {
    const [hit] = hits(`${DIR}/navigator.test.ts`);
    expect(hit?.message).toContain("vi.stubGlobal");
  });

  it("never applies to production files", () => {
    expect(hits("apps/web/src/shared/lib/prod.ts")).toHaveLength(0);
  });
});
