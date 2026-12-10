import { describe, expect, it } from "vitest";

import { AA_TEXT, tokenContrast, type Theme } from "@/testing/contrast";

/**
 * Text token on the background it renders over: a surface, then any overlay or
 * tint laid on it. Each pair below is text the UI draws.
 */
const TEXT_PAIRS: readonly (readonly [string, readonly string[]])[] = [
  ["--foreground", ["--background"]],
  ["--foreground", ["--popover"]],
  ["--muted-foreground", ["--background"]],
  ["--muted-foreground", ["--muted"]],
  ["--fg-secondary", ["--surface", "--selected"]],
  ["--fg-tertiary", ["--canvas"]],
  ["--fg-tertiary", ["--chrome"]],
  ["--fg-secondary", ["--chrome", "--hover"]],
  ["--fg-tertiary", ["--surface", "--selected"]],
  ["--fg-tertiary", ["--raised", "--hover"]],
  ["--primary-foreground", ["--primary"]],
  ["--link", ["--background"]],
  ["--destructive", ["--background"]],
  ["--destructive", ["--popover"]],
  ["--status-failed-fg", ["--raised", "--negative-subtle"]],
  ["--fg-tertiary", ["--surface", "--highlight"]],
  ["--fg-secondary", ["--fill-hover"]],
  ["--signal", ["--surface", "--selected"]],
  ["--success", ["--background"]],
  ["--running", ["--surface"]],
  ["--status-pending-fg", ["--surface", "--status-pending-bg"]],
  ["--status-succeeded-fg", ["--surface", "--status-succeeded-bg"]],
  ["--status-failed-fg", ["--surface", "--status-failed-bg"]],
  ["--status-running-fg", ["--surface", "--status-running-bg"]],
  ["--signal-foreground", ["--signal"]],
];

/** WCAG 1.4.11: an edge that alone identifies a control, on each surface a field sits on. */
const AA_NON_TEXT = 3;
const FIELD_SURFACES = ["--canvas", "--surface", "--raised", "--chrome"];

const THEMES: readonly Theme[] = ["light", "dark"];

describe("token contrast", () => {
  for (const theme of THEMES) {
    for (const surface of FIELD_SURFACES) {
      it(`${theme}: --field-edge on ${surface} meets WCAG non-text contrast (3:1)`, () => {
        expect(
          tokenContrast("--field-edge", [surface], theme)
        ).toBeGreaterThanOrEqual(AA_NON_TEXT);
      });
    }
    for (const [fg, layers] of TEXT_PAIRS) {
      it(`${theme}: ${fg} on ${layers.join(" + ")} meets WCAG AA (4.5:1)`, () => {
        expect(tokenContrast(fg, layers, theme)).toBeGreaterThanOrEqual(
          AA_TEXT
        );
      });
    }
  }
});
