import { describe, expect, it } from "vitest";

import { gateRepoFactory } from "./helpers/gate-repo";

const createGateRepo = gateRepoFactory();

const GATE = "check-boundaries.mjs";

type Pkg = {
  readonly deps?: readonly string[];
  readonly exports?: Record<string, string>;
  /** The workspace's subpath imports (`#core/jobs`). */
  readonly imports?: Record<string, string>;
  readonly files?: Record<string, string>;
};

/** A workspace with `packages/<name>` and `apps/<name>` entries; names are unscoped. */
function workspace(packages: Record<string, Pkg>, apps: Record<string, Pkg>) {
  const repo = createGateRepo([GATE]);
  repo.write(
    "pnpm-workspace.yaml",
    'packages:\n  - "apps/*"\n  - "packages/*"\n'
  );
  repo.write(
    "packages/caps/capabilities.gen.json",
    JSON.stringify([
      {
        id: "net.probe.lookup",
        credentials: [
          { name: "PROBE_API_KEY" },
          { anyOf: ["EITHER_KEY_A", "EITHER_KEY_B"] },
        ],
      },
    ])
  );
  const emit = (dir: string, name: string, pkg: Pkg) => {
    repo.write(
      `${dir}/package.json`,
      JSON.stringify({
        name: `@watchdog/${name}`,
        exports: pkg.exports ?? { ".": "./src/index.ts" },
        ...(pkg.imports ? { imports: pkg.imports } : {}),
        dependencies: Object.fromEntries(
          (pkg.deps ?? []).map((d) => [`@watchdog/${d}`, "workspace:*"])
        ),
      })
    );
    repo.write(`${dir}/src/index.ts`, "export const x = 1;\n");
    for (const [rel, content] of Object.entries(pkg.files ?? {})) {
      repo.write(`${dir}/${rel}`, content);
    }
  };
  for (const [name, pkg] of Object.entries(packages)) {
    emit(`packages/${name}`, name, pkg);
  }
  for (const [name, pkg] of Object.entries(apps)) {
    emit(`apps/${name}`, name, pkg);
  }
  repo.commitAll("workspace");
  return repo;
}

const lib = {
  exports: {
    ".": "./src/index.ts",
    "./cases": "./src/cases/index.ts",
    "./ui/*": "./src/ui/*.tsx",
  },
};

describe("check-boundaries gate", () => {
  it("passes declared imports through declared exports", () => {
    const res = workspace(
      {
        lib,
        user: {
          deps: ["lib"],
          files: {
            "src/a.ts":
              'import { x } from "@watchdog/lib";\nimport type { C } from "@watchdog/lib/cases";\nimport { B } from "@watchdog/lib/ui/button";\nimport fs from "node:fs";\nimport { y } from "./b";\n',
          },
        },
      },
      {}
    ).run(GATE);
    expect(res.code).toBe(0);
    expect(res.output).toContain("check:boundaries: ok");
  });

  it("fails an internal-path import and names the public entry points", () => {
    const res = workspace(
      {
        lib,
        user: {
          deps: ["lib"],
          files: {
            "src/a.ts": 'import { z } from "@watchdog/lib/src/cases/secret";\n',
          },
        },
      },
      {}
    ).run(GATE);
    expect(res.code).toBe(1);
    expect(res.output).toContain("packages/user/src/a.ts");
    expect(res.output).toContain("@watchdog/lib/src/cases/secret");
    expect(res.output).toContain("@watchdog/lib/cases");
    expect(res.output).toContain('"@watchdog/lib"');
  });

  it("fails a bare import of a package with no root export and lists its subpaths", () => {
    const res = workspace(
      {
        sub: {
          exports: {
            "./cases": "./src/cases/index.ts",
            "./jobs": "./src/jobs/index.ts",
          },
        },
        user: {
          deps: ["sub"],
          files: { "src/a.ts": 'import { z } from "@watchdog/sub";\n' },
        },
      },
      {}
    ).run(GATE);
    expect(res.code).toBe(1);
    expect(res.output).toContain('"@watchdog/sub" is not a public entry');
    expect(res.output).toContain('"@watchdog/sub/cases"');
    expect(res.output).toContain('"@watchdog/sub/jobs"');
  });

  it("fails a relative import that reaches into another package", () => {
    const res = workspace(
      {
        lib,
        user: {
          deps: ["lib"],
          files: {
            "src/a.ts": 'export { q } from "../../lib/src/cases/secret";\n',
          },
        },
      },
      {}
    ).run(GATE);
    expect(res.code).toBe(1);
    expect(res.output).toContain("@watchdog/lib");
    expect(res.output).toContain("@watchdog/lib/cases");
  });

  it("fails an undeclared workspace package and names the manifest fix", () => {
    const res = workspace(
      {
        lib,
        user: {
          files: { "src/a.ts": 'import { x } from "@watchdog/lib";\n' },
        },
      },
      {}
    ).run(GATE);
    expect(res.code).toBe(1);
    expect(res.output).toContain("packages/user/src/a.ts");
    expect(res.output).toContain("does not declare @watchdog/lib");
    expect(res.output).toContain("packages/user/package.json");
  });

  it("fails a package importing an app", () => {
    const res = workspace(
      {
        user: {
          deps: ["web"],
          files: { "src/a.ts": 'import { r } from "@watchdog/web";\n' },
        },
      },
      { web: {} }
    ).run(GATE);
    expect(res.code).toBe(1);
    expect(res.output).toContain("packages/user/src/a.ts");
    expect(res.output).toContain("@watchdog/web is an app");
  });

  it("fails an app importing another app", () => {
    const res = workspace(
      {},
      {
        web: {
          deps: ["cli"],
          files: { "src/a.ts": 'import "@watchdog/cli";\n' },
        },
        cli: {},
      }
    ).run(GATE);
    expect(res.code).toBe(1);
    expect(res.output).toContain("@watchdog/cli is an app");
  });

  it("fails an import of a @watchdog package that does not exist", () => {
    const res = workspace(
      { user: { files: { "src/a.ts": 'import("@watchdog/ghost");\n' } } },
      {}
    ).run(GATE);
    expect(res.code).toBe(1);
    expect(res.output).toContain("@watchdog/ghost");
    expect(res.output).toContain("no workspace package");
  });

  it("lets apps import declared packages and a workspace import its own subpath imports", () => {
    const res = workspace(
      {
        lib: {
          ...lib,
          imports: { "#cases": "./src/cases/index.ts" },
          files: {
            "src/self.ts": 'import { x } from "#cases";\n',
          },
        },
      },
      {
        web: {
          deps: ["lib"],
          files: { "src/a.ts": 'import "@watchdog/lib";\n' },
        },
      }
    ).run(GATE);
    expect(res.code).toBe(0);
  });

  it("fails a workspace importing itself by name, and a subpath import it does not map", () => {
    const res = workspace(
      {
        lib: {
          ...lib,
          imports: { "#cases": "./src/cases/index.ts" },
          files: {
            "src/self.ts": 'import { x } from "@watchdog/lib/cases";\n',
            "src/ghost.ts": 'import { y } from "#ghost";\n',
          },
        },
      },
      {}
    ).run(GATE);
    expect(res.code).toBe(1);
    expect(res.output).toContain(
      'packages/lib/src/self.ts:1: "@watchdog/lib/cases" imports @watchdog/lib by its own name'
    );
    expect(res.output).toContain(
      'packages/lib/src/ghost.ts:1: "#ghost" is not a subpath import of @watchdog/lib; use one of: "#cases"'
    );
  });

  it("fails a relative import from one folder of a workspace into another, naming the subpath imports", () => {
    const res = workspace(
      {
        server: {
          imports: { "#db": "./db/src/index.ts" },
          files: {
            "db/src/index.ts": "export const d = 1;\n",
            "auth/src/a.ts": 'import { d } from "../../db/src/index";\n',
            "auth/src/b.ts": 'import { e } from "./c";\n',
            "auth/src/c.ts": "export const e = 1;\n",
          },
        },
      },
      {}
    ).run(GATE);
    expect(res.code).toBe(1);
    expect(res.output).toContain(
      'packages/server/auth/src/a.ts:1: relative import "../../db/src/index" reaches into the db folder of @watchdog/server; import it through the workspace\'s subpath imports: "#db"'
    );
    expect(res.output).not.toContain("auth/src/b.ts");
  });

  it("accepts devDependencies for test files and ignores comments", () => {
    const repo = workspace(
      {
        lib,
        user: {
          files: {
            "src/a.test.ts": 'import { x } from "@watchdog/lib";\n',
            "src/b.ts":
              '// import { x } from "@watchdog/ghost";\n/* from "@watchdog/lib/src/x" */\n',
          },
        },
      },
      {}
    );
    repo.write(
      "packages/user/package.json",
      JSON.stringify({
        name: "@watchdog/user",
        devDependencies: { "@watchdog/lib": "workspace:*" },
      })
    );
    repo.commitAll("dev dep");
    expect(repo.run(GATE).code).toBe(0);
  });

  it("exempts only the generated client AppRouter alias from the relative rule", () => {
    const alias =
      'export type { AppRouter } from "../../../../../packages/server/api/src/router.ts";\n';
    const res = workspace(
      { server: {} },
      {
        cli: {
          files: {
            "client/src/generated/app-router.ts": alias,
            "client/src/generated/other.ts": alias,
          },
        },
      }
    ).run(GATE);
    expect(res.code).toBe(1);
    expect(res.output).toContain("apps/cli/client/src/generated/other.ts:1");
    expect(res.output).not.toContain("app-router.ts");
  });

  it("scans new untracked files so staged additions are checked", () => {
    const repo = workspace({ lib, user: { deps: [] } }, {});
    repo.write("packages/user/src/new.ts", 'import "@watchdog/lib";\n');
    expect(repo.run(GATE).code).toBe(1);
  });

  describe("the deny list", () => {
    it("fails a Cap importing the database even when the server is declared", () => {
      const res = workspace(
        {
          server: { exports: { "./db": "./db/src/index.ts" } },
          caps: {
            deps: ["server"],
            files: { "src/a.ts": 'import { x } from "@watchdog/server/db";\n' },
          },
        },
        {}
      ).run(GATE);
      expect(res.code).toBe(1);
      expect(res.output).toContain("packages/caps/src/a.ts:1");
      expect(res.output).toContain("Caps never write the Graph");
    });

    it("fails the ORM and the Postgres driver anywhere in Caps, tools and tests included", () => {
      const res = workspace(
        {
          caps: {
            files: {
              "src/a.ts": 'import { eq } from "drizzle-orm";\n',
              "src/b.ts": 'import { pgTable } from "drizzle-orm/pg-core";\n',
              "src/__tests__/c.test.ts": 'import postgres from "postgres";\n',
              "tools/src/d.ts": 'const pg = await import("pg");\n',
            },
          },
        },
        {}
      ).run(GATE);
      expect(res.code).toBe(1);
      expect(res.output).toContain('packages/caps/src/a.ts:1: "drizzle-orm"');
      expect(res.output).toContain('"drizzle-orm/pg-core"');
      expect(res.output).toContain(
        'packages/caps/src/__tests__/c.test.ts:1: "postgres"'
      );
      expect(res.output).toContain('packages/caps/tools/src/d.ts:1: "pg"');
    });

    it("fails api reaching the database (by subpath or relative path) or the ORM, and core reaching the ORM", () => {
      const res = workspace(
        {
          server: {
            imports: { "#db": "./db/src/index.ts" },
            files: {
              "db/src/index.ts": "export const x = 1;\n",
              "api/src/a.ts": 'import { x } from "#db";\n',
              "api/src/b.ts": 'import { sql } from "drizzle-orm";\n',
              "api/src/c.ts": 'import { x } from "../../db/src/index";\n',
              "core/src/b.ts": 'import { sql } from "drizzle-orm";\n',
            },
          },
        },
        {}
      ).run(GATE);
      expect(res.code).toBe(1);
      expect(res.output).toContain(
        'packages/server/api/src/a.ts:1: "#db": code under packages/server/api/ may not import #db'
      );
      expect(res.output).toContain(
        'packages/server/api/src/b.ts:1: "drizzle-orm"'
      );
      expect(res.output).toContain(
        'packages/server/api/src/c.ts:1: "../../db/src/index": code under packages/server/api/ may not import #db'
      );
      expect(res.output).toContain(
        'packages/server/core/src/b.ts:1: "drizzle-orm"'
      );
    });

    it("keeps the server folders layered: the worker reaches no database, db reaches no service", () => {
      const res = workspace(
        {
          server: {
            imports: {
              "#db": "./db/src/index.ts",
              "#core": "./core/src/index.ts",
            },
            files: {
              "db/src/index.ts":
                'import { c } from "#core";\nexport const x = c;\n',
              "core/src/index.ts": "export const c = 1;\n",
              "worker/src/main.ts": 'import { x } from "#db";\n',
            },
          },
        },
        {}
      ).run(GATE);
      expect(res.code).toBe(1);
      expect(res.output).toContain(
        'packages/server/worker/src/main.ts:1: "#db": code under packages/server/worker/ may not import #db'
      );
      expect(res.output).toContain(
        'packages/server/db/src/index.ts:1: "#core": code under packages/server/db/src/ may not import #core'
      );
    });

    it("lets db use the ORM and driver, and core use the database", () => {
      const res = workspace(
        {
          server: {
            imports: { "#db": "./db/src/index.ts" },
            files: {
              "db/src/index.ts":
                'import { sql } from "drizzle-orm";\nimport postgres from "postgres";\n',
              "core/src/b.ts": 'import { x } from "#db";\n',
            },
          },
        },
        {}
      ).run(GATE);
      expect(res.code).toBe(0);
    });

    it("does not deny a package whose name only starts with a denied one", () => {
      const res = workspace(
        { caps: { files: { "src/a.ts": 'import x from "pg-format";\n' } } },
        {}
      ).run(GATE);
      expect(res.code).toBe(0);
    });
  });

  describe("specifier forms", () => {
    const BAD = "@watchdog/lib/src/secret";
    const forms: Record<string, string> = {
      "dynamic import on its own line": `const m = await import(\n  "${BAD}"\n);\n`,
      "vi.mock on its own line": `vi.mock(\n  "${BAD}",\n  () => ({})\n);\n`,
      "multi-line named import": `import {\n  a,\n  b\n} from "${BAD}";\n`,
      "import type": `import type { A } from "${BAD}";\n`,
      "multi-line import type": `import type {\n  A\n} from "${BAD}";\n`,
      "export star": `export * from "${BAD}";\n`,
      "require on its own line": `const r = require(\n  "${BAD}"\n);\n`,
      "side-effect import": `import "${BAD}";\n`,
    };

    it.each(Object.entries(forms))(
      "fails an internal path in %s",
      (_n, src) => {
        const res = workspace(
          { lib, user: { deps: ["lib"], files: { "src/a.ts": src } } },
          {}
        ).run(GATE);
        expect(res.code).toBe(1);
        expect(res.output).toContain(BAD);
      }
    );

    it("reports the line where a multi-line import starts", () => {
      const res = workspace(
        {
          lib,
          user: {
            deps: ["lib"],
            files: { "src/a.ts": `const x = 1;\nimport(\n  "${BAD}"\n);\n` },
          },
        },
        {}
      ).run(GATE);
      expect(res.output).toContain("packages/user/src/a.ts:2");
    });

    it("passes the same multi-line forms through public entries and ignores comments", () => {
      const src = [
        'const m = await import(\n  "@watchdog/lib/cases"\n);',
        'vi.mock(\n  "@watchdog/lib",\n  () => ({})\n);',
        'import {\n  a\n} from "@watchdog/lib/ui/button";',
        `// import { z } from "${BAD}";`,
        `/*\n * import { z } from "${BAD}";\n */`,
        "",
      ].join("\n");
      const res = workspace(
        { lib, user: { deps: ["lib"], files: { "src/a.ts": src } } },
        {}
      ).run(GATE);
      expect(res.code).toBe(0);
    });
  });

  describe("tools name no Cap id or Vault slot", () => {
    const tools = (files: Record<string, string>) =>
      workspace(
        {
          caps: {
            files: Object.fromEntries(
              Object.entries(files).map(([rel, src]) => [`tools/${rel}`, src])
            ),
          },
        },
        {}
      ).run(GATE);

    it("passes a clean tools tree, and tests and testing helpers that name a Cap", () => {
      const res = tools({
        "src/a.ts": 'export const url = "https://example.com";\n',
        "src/__tests__/a.test.ts": 'export const id = "net.probe.lookup";\n',
        "src/testing/ids.ts": 'export const slot = "PROBE_API_KEY";\n',
        "src/b.ts": '// the Cap "net.probe.lookup" passes a key\n',
      });
      expect(res.code).toBe(0);
    });

    it("fails a Cap id planted in a tools file", () => {
      const res = tools({
        "src/a.ts": 'export const ua = ["x", "net.probe.lookup"].join(" ");\n',
      });
      expect(res.code).not.toBe(0);
      expect(res.output).toContain("packages/caps/tools/src/a.ts:1");
      expect(res.output).toContain("net.probe.lookup");
      expect(res.output).toContain("Cap id");
    });

    it("fails a Vault slot named by a Cap's declared credential", () => {
      const res = tools({
        "src/a.ts": 'export const slot = "PROBE_API_KEY";\n',
      });
      expect(res.code).not.toBe(0);
      expect(res.output).toContain("Vault slot name");
    });

    it("fails a Vault slot named in a Cap's anyOf credential group", () => {
      const res = tools({
        "src/a.ts": "export const slot = 'EITHER_KEY_B';\n",
      });
      expect(res.code).not.toBe(0);
      expect(res.output).toContain("EITHER_KEY_B");
    });

    it("reads each literal to its own quote, so an apostrophe earlier on the line hides nothing", () => {
      const res = tools({
        "src/a.ts": 'export const m = ["Couldn\'t load", "PROBE_API_KEY"];\n',
      });
      expect(res.code).not.toBe(0);
      expect(res.output).toContain("PROBE_API_KEY");
    });

    it("fails a Cap id inside a longer literal, at the line it sits on in a template over several lines", () => {
      const res = tools({
        "src/a.ts": "export const ua = `watchdog/1.0\n(net.probe.lookup)`;\n",
      });
      expect(res.code).not.toBe(0);
      expect(res.output).toContain("packages/caps/tools/src/a.ts:2");
      expect(res.output).toContain("net.probe.lookup");
    });

    it("does not match a Cap id or slot inside a longer name or host", () => {
      const res = tools({
        "src/a.ts":
          'export const a = "https://net.probe.lookup.example.com/x";\nexport const b = "MY_PROBE_API_KEY_2";\n',
      });
      expect(res.code).toBe(0);
    });

    it("applies only to packages/caps/tools", () => {
      const res = workspace(
        {
          other: {
            files: { "src/a.ts": 'export const s = "PROBE_API_KEY";\n' },
          },
        },
        {}
      ).run(GATE);
      expect(res.code).toBe(0);
    });
  });
  describe("core folders import no cycle", () => {
    const core = (files: Record<string, string>) =>
      workspace(
        {
          server: {
            files: Object.fromEntries(
              Object.entries(files).map(([rel, src]) => [`core/${rel}`, src])
            ),
          },
        },
        {}
      ).run(GATE);

    it("passes folders that import in one direction, and tests, root files and same-folder imports", () => {
      const res = core({
        "src/jobs/start.ts":
          'import { c } from "../cases/access";\nimport { l } from "./local";\nexport const s = [c, l];\n',
        "src/jobs/local.ts": "export const l = 1;\n",
        "src/cases/access.ts": "export const c = 1;\n",
        "src/cases/__tests__/access.test.ts":
          'import { s } from "../../jobs/start";\nexport const t = s;\n',
        "src/entry.ts":
          'export { s } from "./jobs/start";\nexport { c } from "./cases/access";\n',
      });
      expect(res.output).toContain("check:boundaries: ok");
      expect(res.code).toBe(0);
    });

    it("fails a cycle of three folders and names the folders and each import", () => {
      const res = core({
        "src/cases/a.ts": 'export { b } from "../jobs/b";\n',
        "src/jobs/b.ts": 'export { c } from "../graph/c";\n',
        "src/graph/c.ts":
          'import type { a } from "../cases/a";\nexport const c = 1;\n',
      });
      expect(res.code).toBe(1);
      expect(res.output).toContain(
        "cases, graph, jobs import each other in a cycle"
      );
      expect(res.output).toContain(
        'cases -> jobs (packages/server/core/src/cases/a.ts:1 "../jobs/b")'
      );
      expect(res.output).toContain(
        'graph -> cases (packages/server/core/src/graph/c.ts:1 "../cases/a")'
      );
    });

    it("counts an import of a folder's index (`../jobs`) as an edge to that folder", () => {
      const res = core({
        "src/jobs/index.ts": 'export { a } from "../cases/a";\n',
        "src/cases/a.ts": 'import { j } from "../jobs";\nexport const a = j;\n',
      });
      expect(res.code).toBe(1);
      expect(res.output).toContain("cases, jobs import each other in a cycle");
    });

    it("counts a subpath import (`#core/jobs`) as a folder edge", () => {
      const res = workspace(
        {
          server: {
            imports: {
              "#core/jobs": "./core/src/jobs/index.ts",
              "#core/cases": "./core/src/cases/index.ts",
            },
            files: {
              "core/src/jobs/index.ts":
                'import { a } from "#core/cases";\nexport const j = a;\n',
              "core/src/cases/index.ts":
                'import { j } from "#core/jobs";\nexport const a = j;\n',
            },
          },
        },
        {}
      ).run(GATE);
      expect(res.code).toBe(1);
      expect(res.output).toContain("cases, jobs import each other in a cycle");
    });

    it("fails a two-folder cycle between unlisted folders", () => {
      const res = core({
        "src/cases/a.ts":
          'import { b } from "../jobs/b";\nexport const a = b;\n',
        "src/jobs/b.ts":
          'import { a } from "../cases/a";\nexport const b = a;\n',
      });
      expect(res.code).toBe(1);
      expect(res.output).toContain("cases, jobs import each other in a cycle");
    });

    it("fails a non-test infra file that imports a domain folder, naming the import", () => {
      const res = core({
        "src/infra/db.ts":
          'import { s } from "../export/settings";\nexport const d = s;\n',
        "src/export/settings.ts": "export const s = 1;\n",
      });
      expect(res.code).toBe(1);
      expect(res.output).toContain(
        'packages/server/core/src/infra/db.ts:1: "../export/settings": infra holds no domain'
      );
    });

    it("passes infra importing errors, and a test under infra importing a domain", () => {
      const res = core({
        "src/infra/db.ts":
          'import { e } from "../errors/tagged";\nexport const d = e;\n',
        "src/errors/tagged.ts": "export const e = 1;\n",
        "src/infra/__tests__/db.test.ts":
          'import { s } from "../../export/settings";\nexport const t = s;\n',
        "src/export/settings.ts": "export const s = 1;\n",
      });
      expect(res.output).toContain("check:boundaries: ok");
      expect(res.code).toBe(0);
    });

    it("does not apply outside packages/server/core", () => {
      const res = workspace(
        {
          other: {
            files: {
              "src/a/x.ts":
                'import { y } from "../b/y";\nexport const x = y;\n',
              "src/b/y.ts":
                'import { x } from "../a/x";\nexport const y = x;\n',
            },
          },
        },
        {}
      ).run(GATE);
      expect(res.code).toBe(0);
    });
  });
  describe("web domains import no cycle", () => {
    const web = (files: Record<string, string>) =>
      workspace({}, { web: { files } }).run(GATE);

    it("passes domains that import in one direction, and tests, shared and same-domain imports", () => {
      const res = web({
        "src/domains/jobs/run.ts":
          'import { c } from "@/domains/cases/access";\nimport { l } from "./local";\nexport const s = [c, l];\n',
        "src/domains/jobs/local.ts": "export const l = 1;\n",
        "src/domains/cases/access.ts": "export const c = 1;\n",
        "src/domains/cases/__tests__/access.test.ts":
          'import { s } from "@/domains/jobs/run";\nexport const t = s;\n',
        "src/shared/x.ts": 'export { c } from "@/domains/cases/access";\n',
      });
      expect(res.output).toContain("check:boundaries: ok");
      expect(res.code).toBe(0);
    });

    it("sees a dynamic import with a comment before its specifier", () => {
      const res = web({
        "src/domains/jobs/a.ts":
          'export const load = () => import(/* webpackChunkName: "b" */ "@/domains/cases/b");\n',
        "src/domains/cases/b.ts":
          'import { load } from "../jobs/a";\nexport const c = load;\n',
      });
      expect(res.code).toBe(1);
      expect(res.output).toContain("cases, jobs import each other in a cycle");
    });

    it("fails a two-domain cycle and names the domains and one import per edge", () => {
      const res = web({
        "src/domains/jobs/a.ts":
          'import { c } from "@/domains/cases/b";\nexport const a = c;\n',
        "src/domains/jobs/a2.ts":
          'import { c } from "@/domains/cases/b";\nexport const a2 = c;\n',
        "src/domains/cases/b.ts":
          'import { a } from "../jobs/a";\nexport const c = a;\n',
      });
      expect(res.code).toBe(1);
      expect(res.output).toContain("cases, jobs import each other in a cycle");
      expect(res.output).toContain(
        'jobs -> cases (apps/web/src/domains/jobs/a.ts:1 "@/domains/cases/b")'
      );
      expect(res.output).toContain(
        'cases -> jobs (apps/web/src/domains/cases/b.ts:1 "../jobs/a")'
      );
    });

    it("fails a cycle of three domains", () => {
      const res = web({
        "src/domains/a/x.ts": 'export { y } from "@/domains/b/y";\n',
        "src/domains/b/y.ts": 'export { z } from "@/domains/c/z";\n',
        "src/domains/c/z.ts":
          'import type { x } from "@/domains/a/x";\nexport const z = 1;\n',
      });
      expect(res.code).toBe(1);
      expect(res.output).toContain("a, b, c import each other in a cycle");
    });

    it("does not count a path through app/, which is not a domain", () => {
      const res = web({
        "src/domains/a/x.ts": 'export { w } from "@/app/wire";\n',
        "src/app/wire.ts":
          'export { y } from "@/domains/b/y";\nexport const w = 1;\n',
        "src/domains/b/y.ts":
          'import { w } from "@/app/wire";\nexport const y = w;\n',
      });
      expect(res.output).toContain("check:boundaries: ok");
      expect(res.code).toBe(0);
    });
  });
});
