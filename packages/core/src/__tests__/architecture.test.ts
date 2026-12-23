import { describe, expect, test } from "bun:test";
import path from "node:path";

import { readProductionSources } from "../testing";

const repoRoot = path.join(import.meta.dir, "..", "..", "..", "..");

/** Runtime source roots that must stay free of Bun/Node-only APIs. */
const RUNTIME_ROOTS = [
  "packages/core/src",
  "packages/ui/src",
  "apps/web/src",
  "apps/desktop/src",
  "apps/atelier/src",
];

const FORBIDDEN: { label: string; pattern: RegExp }[] = [
  {
    label: "bun:* import",
    pattern: /from\s+["']bun(?::[\w-]+)?["']|import\(\s*["']bun:/u,
  },
  {
    label: "node:* import",
    pattern: /from\s+["']node:[\w/-]+["']|import\(\s*["']node:/u,
  },
  {
    label: "bare fs/path import",
    pattern: /from\s+["'](?:fs|fs\/promises|path)["']/u,
  },
  { label: "Bun global", pattern: /\bBun\.\w+/u },
  { label: "require()", pattern: /\brequire\(\s*["']/u },
];

describe("runtime boundary", () => {
  test("no Bun/Node runtime APIs outside tests", async () => {
    const violations: string[] = [];
    let scanned = 0;
    for (const root of RUNTIME_ROOTS) {
      const sources = await readProductionSources(path.join(repoRoot, root));
      for (const [file, source] of sources) {
        scanned += 1;
        for (const { label, pattern } of FORBIDDEN) {
          if (pattern.test(source)) {
            violations.push(`${root}/${file}: ${label}`);
          }
        }
      }
    }
    expect(scanned).toBeGreaterThan(0);
    expect(violations).toEqual([]);
  });

  test("the test adapter is not reachable from the core entry point", async () => {
    const entry = await Bun.file(
      path.join(repoRoot, "packages/core/src/index.ts")
    ).text();
    expect(entry).not.toContain("testing");
  });
});
