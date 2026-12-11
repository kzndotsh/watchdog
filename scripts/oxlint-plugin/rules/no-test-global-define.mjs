import { isRecord } from "../lib/ast.mjs";
import { propertyName } from "../lib/effect-calls.mjs";

/**
 * @typedef {import("../lib/scope.mjs").ScopeContext & { report: (diagnostic: { node: unknown, message: string }) => void }} RuleContext
 */

const GLOBALS = new Set([
  "globalThis",
  "window",
  "navigator",
  "document",
  "history",
  "location",
]);

/**
 * True when `name` at `node` is declared in this file. Environment globals sit in the
 * global scope with no definitions, so a variable without defs is still the global.
 * @param {RuleContext} context
 * @param {string} name
 * @param {unknown} node
 */
const isDeclared = (context, name, node) => {
  let scope = context.sourceCode?.getScope?.(node) ?? null;
  while (scope) {
    const variable = scope.set.get(name);
    if (variable) return variable.defs.length > 0;
    scope = scope.upper;
  }
  return false;
};

/**
 * The global a `defineProperty` target names: `navigator`, `globalThis.navigator`,
 * `window["history"]`. A name bound in scope (an iframe's `window`, a parameter) is not one.
 * @param {RuleContext} context
 * @param {unknown} target
 * @returns {string | null}
 */
const globalTarget = (context, target) => {
  if (!isRecord(target)) return null;
  if (target.type === "Identifier" && typeof target.name === "string") {
    return GLOBALS.has(target.name) && !isDeclared(context, target.name, target)
      ? target.name
      : null;
  }
  if (target.type === "MemberExpression") {
    const root = globalTarget(context, target.object);
    const prop = propertyName(target);
    return root === null || prop === null ? null : `${root}.${prop}`;
  }
  return null;
};

/**
 * Bans `Object.defineProperty` on a browser global in tests: nothing restores it, so the
 * next file in the shared worker inherits the fake. `vi.stubGlobal` is undone after every
 * test (`unstubGlobals`).
 */
export const noTestGlobalDefine = {
  meta: {
    type: "problem",
    docs: {
      description:
        "Ban Object.defineProperty on a browser global in tests; use vi.stubGlobal.",
    },
  },
  /** @param {RuleContext} context */
  create(context) {
    return {
      /** @param {Record<string, unknown>} node */
      CallExpression(node) {
        const { callee } = node;
        if (
          !isRecord(callee) ||
          callee.type !== "MemberExpression" ||
          !isRecord(callee.object) ||
          callee.object.name !== "Object" ||
          isDeclared(context, "Object", callee.object) ||
          propertyName(callee) !== "defineProperty" ||
          !Array.isArray(node.arguments)
        ) {
          return;
        }
        const name = globalTarget(context, node.arguments[0]);
        if (name === null) return;
        context.report({
          node,
          message: `Object.defineProperty(${name}, ...) outlives the test: the shared worker's next file inherits it. Use vi.stubGlobal (restored after each test by unstubGlobals), e.g. vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } }).`,
        });
      },
    };
  },
};
