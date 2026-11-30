import { describe, expect, test } from "bun:test";
import { readdir } from "node:fs/promises";
import path from "node:path";

const repoRoot = path.join(import.meta.dir, "..", "..", "..", "..");

/** Runtime source roots that must stay free of Bun/Node-only APIs. */
const RUNTIME_ROOTS = [
  "packages/core/src",
  "packages/ui/src",
  "apps/web/src",
  "apps/desktop/src",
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

const SOURCE_FILE = /\.(?:ts|tsx|mts|js|jsx)$/u;
const isExempt = (file: string): boolean =>
  /\.test\.tsx?$/u.test(file) ||
  file.includes("/__tests__/") ||
  file.includes("/testing/") ||
  file.includes("/node_modules/");

const listSourceFiles = async (root: string): Promise<string[]> => {
  const absolute = path.join(repoRoot, root);
  const entries = await readdir(absolute, { recursive: true }).catch(() => []);
  return entries
    .map((entry) => path.join(absolute, entry))
    .filter((file) => SOURCE_FILE.test(file) && !isExempt(file));
};

const stripComments = (source: string): string =>
  source.replaceAll(/\/\*[\s\S]*?\*\//gu, "").replaceAll(/^\s*\/\/.*$/gmu, "");

describe("runtime boundary", () => {
  test("no Bun/Node runtime APIs outside tests", async () => {
    const violations: string[] = [];
    let scanned = 0;
    for (const root of RUNTIME_ROOTS) {
      for (const file of await listSourceFiles(root)) {
        scanned += 1;
        const source = stripComments(await Bun.file(file).text());
        for (const { label, pattern } of FORBIDDEN) {
          if (pattern.test(source)) {
            violations.push(`${path.relative(repoRoot, file)}: ${label}`);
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
