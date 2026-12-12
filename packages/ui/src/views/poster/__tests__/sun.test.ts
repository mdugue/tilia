import { expect, test } from "bun:test";

import { createLargeDemoTree, loadSnapshot, openTreeStore } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { layoutSun } from "../sun";
import { WORDS } from "./words";

test(
  "every line of the large demo family becomes a fan, and most names are readable",
  async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    const { homePersonId } = await createLargeDemoTree(store, {});
    const snapshot = await loadSnapshot(store.db);
    const layout = layoutSun(snapshot, homePersonId, WORDS);
    expect(layout.shown).toBe(snapshot.persons.size);
    expect(layout.fans.some((fan) => fan.ancestor)).toBe(true);
    expect(layout.legend.length).toBeGreaterThan(1);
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

test(
  "fans coloured by century take the colours in the order of time",
  async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    const { homePersonId } = await createLargeDemoTree(store, {});
    const snapshot = await loadSnapshot(store.db);
    const layout = layoutSun(snapshot, homePersonId, WORDS, {
      colouring: "born",
      period: "100",
    });
    const centuries = layout.legend.map((item) =>
      Number(item.label.replace("Century ", ""))
    );
    expect(centuries).toEqual(centuries.toSorted((a, b) => a - b));
    expect(layout.labels).toHaveLength(0);
  },
  { timeout: 120_000 }
);

test(
  "by stem of birth, a fan wears its founder's colour and who married in keeps their own",
  async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    const { homePersonId } = await createLargeDemoTree(store, {});
    const snapshot = await loadSnapshot(store.db);
    const layout = layoutSun(snapshot, homePersonId, WORDS, {
      colouring: "stem",
    });
    expect(layout.legend.length).toBeGreaterThan(1);
    expect(layout.legend.every((item) => item.label.startsWith("Stem "))).toBe(
      true
    );
    const [largest] = layout.fans.toSorted(
      (a, b) => b.segments.length - a.segments.length
    );
    const own = largest?.segments.filter((segment) => !segment.married) ?? [];
    expect(own.every((segment) => segment.hue === largest?.group)).toBe(true);
    const fromElsewhere = layout.fans.flatMap((fan) =>
      fan.segments.filter(
        (segment) => segment.married && segment.hue !== fan.group
      )
    );
    expect(fromElsewhere.length).toBeGreaterThan(0);
  },
  { timeout: 120_000 }
);

test(
  "a line's colour goes on through daughters into other fans, and bridges lead there",
  async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    const { homePersonId } = await createLargeDemoTree(store, {});
    const snapshot = await loadSnapshot(store.db);
    const plain = layoutSun(snapshot, homePersonId, WORDS);
    // A daughter whose children stand in her husband's fan.
    const [bridge] = plain.bridges;
    const daughter = bridge ? snapshot.persons.get(bridge.fromId) : undefined;
    if (!(bridge && daughter)) {
      throw new Error("the large demo family has a daughter with a bridge");
    }
    const lined = {
      ...snapshot,
      persons: new Map([
        ...snapshot.persons,
        [daughter.id, { ...daughter, lineage: "Testlinie" }],
      ]),
    };
    const layout = layoutSun(lined, homePersonId, WORDS, {
      colouring: "lineage",
    });
    const line = layout.legend.find((item) => item.label === "Testlinie");
    const fansWithLine = layout.fans.filter((fan) =>
      fan.segments.some((segment) => segment.hue === line?.group)
    );
    expect(fansWithLine.length).toBeGreaterThan(1);
    const byMother = layoutSun(lined, homePersonId, WORDS, {
      colouring: "lineage",
      descent: "mother",
    });
    expect(byMother.shown).toBe(layout.shown);
  },
  { timeout: 120_000 }
);
