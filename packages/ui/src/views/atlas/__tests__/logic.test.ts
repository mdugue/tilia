import { expect, test } from "bun:test";

import {
  createLargeDemoTree,
  loadSnapshot,
  META_KEYS,
  openTreeStore,
} from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import {
  buildLives,
  gatheringsIn,
  peopleIn,
  regionsOf,
  sidesOf,
} from "../logic";

const THIS_YEAR = 2026;

test(
  "the large demo family lives at home and in two regions overseas, on four sides",
  async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    await createLargeDemoTree(store, {});
    const snapshot = await loadSnapshot(store.db);
    const lives = buildLives(snapshot, THIS_YEAR);

    // Home is framed alone; the emigrants overseas have regions of their own.
    const [home, ...abroad] = regionsOf(snapshot, lives);
    expect(home?.name).toBe("Deutschland");
    const [[west], [east]] = home?.bounds ?? [[0], [0]];
    expect(east - west).toBeLessThan(20);
    const in1890 = gatheringsIn(lives, 1890);
    const overseas = abroad.filter((region) => peopleIn(region, in1890) > 0);
    expect(overseas.map((region) => region.name).toSorted()).toEqual([
      "Brasilien",
      "Vereinigte Staaten",
    ]);

    // A church is shown as the village it stands in.
    const names = in1890.map(
      (gathering) => snapshot.places.get(gathering.placeId)?.type
    );
    expect(names).not.toContain("building");

    const sides = sidesOf(
      snapshot,
      snapshot.meta.get(META_KEYS.homePersonId) ?? undefined
    );
    expect(sides.rootIds).toHaveLength(4);
    expect(sides.sideOf.size).toBeGreaterThan(lives.length / 2);
  },
  { timeout: 60_000 }
);
