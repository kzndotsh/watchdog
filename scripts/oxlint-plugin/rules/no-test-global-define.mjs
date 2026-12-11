import { isRecord } from "../lib/ast.mjs";

/**
 * @typedef {{ report: (diagnostic: { node: unknown, message: string }) => void }} RuleContext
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
 * The global a `defineProperty` target names: `navigator`, `globalThis.navigator`,
 * `window.history`. A file-local binding of the same name (an iframe's `window`) is not one.
 * @param {unknown} target
 * @param {Set<string>} locals
 * @returns {string | null}
 */
const globalTarget = (target, locals) => {
  if (!isRecord(target)) return null;
  if (target.type === "Identifier" && typeof target.name === "string") {
    return GLOBALS.has(target.name) && !locals.has(target.name)
      ? target.name
      : null;
  }
  if (target.type === "MemberExpression") {
    const root = globalTarget(target.object, locals);
    const prop = isRecord(target.property) ? target.property.name : null;
    return root === null || typeof prop !== "string" ? null : `${root}.${prop}`;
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
    /** @type {Set<string>} */
    const locals = new Set();
    return {
      /** @param {Record<string, unknown>} node */
      VariableDeclarator(node) {
        if (isRecord(node.id) && typeof node.id.name === "string") {
          locals.add(node.id.name);
        }
      },
      /** @param {Record<string, unknown>} node */
      "CallExpression:exit"(node) {
        const { callee } = node;
        if (
          !isRecord(callee) ||
          callee.type !== "MemberExpression" ||
          !isRecord(callee.object) ||
          callee.object.name !== "Object" ||
          !isRecord(callee.property) ||
          callee.property.name !== "defineProperty" ||
          !Array.isArray(node.arguments)
        ) {
          return;
        }
        const name = globalTarget(node.arguments[0], locals);
        if (name === null) return;
        context.report({
          node,
          message: `Object.defineProperty(${name}, ...) outlives the test: the shared worker's next file inherits it. Use vi.stubGlobal (restored after each test by unstubGlobals), e.g. vi.stubGlobal("navigator", { clipboard: { writeText } }).`,
        });
      },
    };
  },
};
