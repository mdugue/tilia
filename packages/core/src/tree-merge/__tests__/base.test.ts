import { describe, expect, test } from "bun:test";

import { createDemoTree, createLargeDemoTree } from "../../demo";
import { exportGedcom } from "../../gedcom";
import type { GedcomVersion } from "../../gedcom";
import { openTreeStore } from "../../store/store";
import type { TreeStore } from "../../store/store";
import { createBunSqliteTestAdapter } from "../../testing";
import { fingerprintsOf } from "../base";
import { readIncoming } from "../incoming";

const NOW = 1_700_000_000_000;

const openStore = async (): Promise<TreeStore> =>
  await openTreeStore(createBunSqliteTestAdapter(), { name: "Test" });

const differing = (
  left: Record<string, string>,
  right: Record<string, string>
): string[] =>
  [...new Set([...Object.keys(left), ...Object.keys(right)])].filter(
    (key) => left[key] !== right[key]
  );

describe("fingerprints of a stand (D-110)", () => {
  for (const version of ["7.0", "5.5.1"] as GedcomVersion[]) {
    test(`an unchanged record reads the same after GEDCOM ${version}`, async () => {
      const store = await openStore();
      await createDemoTree(store);
      const here = await store.snapshot();
      const { bytes } = exportGedcom(here, { version });
      const back = await readIncoming(null, bytes, { now: NOW });
      expect(
        differing(fingerprintsOf(here), fingerprintsOf(back.snapshot))
      ).toEqual([]);
    });
  }

  test("an unchanged record reads the same in a large family", async () => {
    const store = await openStore();
    await createLargeDemoTree(store, { persons: 600 });
    const here = await store.snapshot();
    const { bytes } = exportGedcom(here, { version: "7.0" });
    const back = await readIncoming(null, bytes, { now: NOW });
    expect(
      differing(fingerprintsOf(here), fingerprintsOf(back.snapshot))
    ).toEqual([]);
  });
});
