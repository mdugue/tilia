import { expect, test } from "bun:test";

import { createLargeDemoTree, loadSnapshot, openTreeStore } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { layoutPoster } from "../layout";

test(
  "everyone of the large demo family is drawn on a poster shaped like paper",
  async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    const { homePersonId } = await createLargeDemoTree(store, {});
    const snapshot = await loadSnapshot(store.db);
    const layout = layoutPoster(snapshot, "all", homePersonId, 0);
    expect(layout.shown).toBe(snapshot.persons.size);
    // Side by side, the trees of 3,000 persons made a strip 100 m wide.
    const ratio = layout.width / layout.height;
    expect(ratio).toBeGreaterThan(0.5);
    expect(ratio).toBeLessThan(3);
  },
  { timeout: 60_000 }
);

test(
  "the ancestors as a fan give their smallest name for the paper advice",
  async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    const { homePersonId } = await createLargeDemoTree(store, {});
    const snapshot = await loadSnapshot(store.db);
    const small = layoutPoster(snapshot, "fan", homePersonId, 4);
    const large = layoutPoster(snapshot, "fan", homePersonId, 8);
    expect(small.fan).toBeDefined();
    expect(small.shown).toBeGreaterThan(1);
    expect(large.shown).toBeGreaterThan(small.shown);
    // The outer rings of a deep fan have thin slots with smaller names.
    expect(large.nameSize ?? 0).toBeLessThan(small.nameSize ?? 0);
    expect(large.width).toBeGreaterThan(small.width);
  },
  { timeout: 60_000 }
);
