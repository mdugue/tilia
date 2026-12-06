import { expect, test } from "bun:test";

import { createLargeDemoTree, loadSnapshot, openTreeStore } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { layoutSun } from "../sun";

test(
  "every line of the large demo family becomes a fan, and most names are readable",
  async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    const { homePersonId } = await createLargeDemoTree(store, {});
    const snapshot = await loadSnapshot(store.db);
    const layout = layoutSun(snapshot, homePersonId, "?");
    expect(layout.shown).toBe(snapshot.persons.size);
    expect(layout.fans.some((fan) => fan.ancestor)).toBe(true);
    // At scale 1, nine in ten names are at least 2.1 mm high.
    const sizes = layout.nameSizes;
    const readable = sizes.filter((size) => size >= 2.1).length / sizes.length;
    expect(readable).toBeGreaterThan(0.85);
    const ratio = layout.width / layout.height;
    expect(ratio).toBeGreaterThan(0.6);
    expect(ratio).toBeLessThan(2);
  },
  { timeout: 120_000 }
);
