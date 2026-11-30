import { beforeAll, describe, expect, test } from "bun:test";
import path from "node:path";

import { displayName } from "../../../snapshot";
import { createBunSqliteTestAdapter } from "../../../testing";
import { createMemoryMediaStore, openTestStore } from "../../__tests__/support";
import { createLargeDemoTree } from "../../large/tree";
import { DEMO_DOCS_PATH, generateDemoDocs } from "../generate";

const REPO_ROOT = path.join(
  import.meta.dir,
  "..",
  "..",
  "..",
  "..",
  "..",
  ".."
);
const DOCUMENTED_PERSON =
  /`(?<id>[0-9a-f-]{36})` (?<name>[^<|(]*?) \((?:born |no dates|\d|\?)/gu;
const DOCUMENTED_FAMILY = /Family `(?<id>[0-9a-f-]{36})`/gu;

let committed = "";

beforeAll(async () => {
  committed = await Bun.file(path.join(REPO_ROOT, DEMO_DOCS_PATH)).text();
});

describe("docs/DEMO_FAMILIES.md", () => {
  test("is up to date with the generator", async () => {
    const generated = await generateDemoDocs(
      () => createBunSqliteTestAdapter(),
      createMemoryMediaStore
    );
    if (generated !== committed) {
      throw new Error(
        `${DEMO_DOCS_PATH} is out of date. Run: bun packages/core/scripts/write-demo-docs.ts`
      );
    }
    expect(generated).toBe(committed);
  });

  test("documents ids and names that exist in the generated tree", async () => {
    const store = await openTestStore();
    await createLargeDemoTree(store);
    const snapshot = await store.snapshot();
    const persons = [...committed.matchAll(DOCUMENTED_PERSON)];
    expect(persons.length).toBeGreaterThan(150);
    for (const match of persons) {
      const { id = "", name = "" } = match.groups ?? {};
      expect(snapshot.persons.has(id)).toBe(true);
      expect(displayName(snapshot, id) || "(no name)").toBe(name);
    }
    const families = [...committed.matchAll(DOCUMENTED_FAMILY)];
    expect(families.length).toBeGreaterThan(10);
    for (const match of families) {
      expect(snapshot.families.has(match.groups?.id ?? "")).toBe(true);
    }
  });

  test("lists every deliberate problem with its sanity code", () => {
    for (const code of [
      "birth_after_death",
      "mother_too_old",
      "marriage_too_young",
      "child_after_father_death",
      "sibling_too_close",
      "duplicate_candidate",
      "probably_dead_no_death",
    ]) {
      expect(committed).toContain(`\`${code}\``);
    }
  });
});
