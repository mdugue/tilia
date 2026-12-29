import { expect, test } from "bun:test";

import {
  createDemoTree,
  createLargeDemoTree,
  loadSnapshot,
  openTreeStore,
  primaryName,
} from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { legendEntries } from "../colours";
import { CORE, nameMiddle, point } from "../rings";
import type { RingSegment } from "../rings";
import { layoutSun } from "../sun";
import type { SunFan } from "../sun";
import { treeOf } from "./family-tree";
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

/** The paper-coloured edge a fan is cut off with reaches this far past its fields. */
const EDGE = 2;
const FULL = 2 * Math.PI;
const turned = (angle: number) => ((angle % FULL) + FULL) % FULL;

/** Whether (x, y) lies under a fan as it is drawn, its edge included. */
const isUnder = (fan: SunFan, x: number, y: number): boolean => {
  const distance = Math.hypot(x - fan.x, y - fan.y);
  if (distance <= CORE + EDGE) {
    return true;
  }
  const angle = turned(Math.atan2(y - fan.y, x - fan.x));
  const aside = EDGE / distance;
  return fan.segments.some(({ sector }) => {
    const into = turned(angle - turned(sector.from));
    return (
      (into <= sector.to - sector.from + aside || into >= FULL - aside) &&
      distance <= sector.outer + EDGE &&
      distance >= sector.inner - EDGE
    );
  });
};

/** Points on the outline of a name: its lines' ends and middles, top and bottom. */
const inkOf = (segment: RingSegment): [number, number][] => {
  const { cx, cy, inner, outer, from, to } = segment.sector;
  const size = segment.fontSize;
  const angle = segment.along ? nameMiddle({ from, to }) : (from + to) / 2;
  const inward = Math.sin(angle) > 0 ? 1 : -1;
  return segment.lines.flatMap((line, index) => {
    const width = WORDS.width(line, segment.strong) * size;
    const off = (segment.offsets[index] ?? 0) * size;
    const points: [number, number][] = [];
    for (const rise of [-size / 2, size / 2]) {
      for (const share of [-0.5, 0, 0.5]) {
        if (segment.along) {
          const radius = (inner + outer) / 2 + inward * off + rise;
          points.push(point(cx, cy, radius, angle + (share * width) / radius));
        } else {
          const distance = Math.hypot(segment.x - cx, segment.y - cy);
          const [px, py] = point(cx, cy, distance + share * width, angle);
          points.push([
            px - Math.sin(angle) * (off + rise),
            py + Math.cos(angle) * (off + rise),
          ]);
        }
      }
    }
    return points;
  });
};

test("where fans lie over each other, they leave every name free", async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const { homePersonId } = await createDemoTree(store, {});
  const snapshot = await loadSnapshot(store.db);
  for (const arrangement of ["fill", "round", "islands", "time"] as const) {
    const { fans } = layoutSun(snapshot, homePersonId, WORDS, { arrangement });
    const hidden = fans.flatMap((fan, index) => {
      // Later fans are drawn over earlier ones.
      const above = fans.slice(index + 1);
      return fan.segments
        .filter((segment) =>
          inkOf(segment).some(([x, y]) =>
            above.some((other) => isUnder(other, x, y))
          )
        )
        .map((segment) => `${arrangement}: ${segment.lines.join(" ")}`);
    });
    expect(hidden).toEqual([]);
  }
  // The fans still lie over each other somewhere: overlap is kept where no name is.
  const { fans } = layoutSun(snapshot, homePersonId, WORDS);
  const overlapping = fans.some((fan, index) =>
    fans
      .slice(index + 1)
      .some((other) =>
        fan.segments.some(({ sector }) =>
          [0.1, 0.5, 0.9].some((share) =>
            isUnder(
              other,
              ...point(
                sector.cx,
                sector.cy,
                sector.outer - 1,
                sector.from + share * (sector.to - sector.from)
              )
            )
          )
        )
      )
  );
  expect(overlapping).toBe(true);
});

test("a larger stem carries its name as a crown outside its last ring", async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const { homePersonId } = await createLargeDemoTree(store, {});
  const snapshot = await loadSnapshot(store.db);
  const { fans, width, height } = layoutSun(snapshot, homePersonId, WORDS);
  const crowned = fans.filter((fan) => fan.crown);
  expect(crowned.length).toBeGreaterThan(0);
  for (const fan of crowned) {
    const { crown } = fan;
    if (!crown) {
      continue;
    }
    const outermost = Math.max(
      ...fan.segments.map((segment) => segment.sector.outer)
    );
    // Outside every field, in capitals, and on the sheet.
    expect(crown.radius - crown.size / 2).toBeGreaterThan(outermost);
    expect(crown.text).toBe(crown.text.toUpperCase());
    // The fan is turned so that its name stands on top, as a heading.
    expect(Math.sin(crown.angle)).toBeCloseTo(-1);
    const [x, y] = point(fan.x, fan.y, crown.radius, crown.angle);
    expect(x).toBeGreaterThan(0);
    expect(x).toBeLessThan(width);
    expect(y).toBeGreaterThan(0);
    expect(y).toBeLessThan(height);
  }
  // A founder alone, or with few around them, says the name in the middle only.
  expect(fans.some((fan) => !fan.crown)).toBe(true);
}, 60_000);

test("a crown says the surname with what stands before it", async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const { homePersonId } = await createLargeDemoTree(store, {});
  const snapshot = await loadSnapshot(store.db);
  const crowned = () =>
    layoutSun(snapshot, homePersonId, WORDS).fans.filter((fan) => fan.crown);
  const [before] = crowned();
  const name = primaryName(snapshot, before?.founderId ?? "");
  if (!(before && name)) {
    throw new Error("the demo family has a crowned stem");
  }
  name.surnamePrefix = "von der";
  const after = crowned().find((fan) => fan.founderId === before.founderId);
  expect(after?.crown?.text).toBe(`VON DER ${before.crown?.text}`);
}, 60_000);

test("a place is written behind the fans only where no legend names it", async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const { homePersonId } = await createLargeDemoTree(store, {});
  const snapshot = await loadSnapshot(store.db);
  const plain = layoutSun(snapshot, homePersonId, WORDS);
  const named = layoutSun(snapshot, homePersonId, WORDS, { legend: true });
  const inLegend = new Set(
    legendEntries(named.legend).map((entry) => entry.group)
  );
  expect(plain.labels.length).toBeGreaterThan(0);
  expect(named.labels).toEqual(
    plain.labels.filter((label) => !inLegend.has(label.group))
  );
}, 60_000);

test("nobody has a fan of their own and a place in another's disc", async () => {
  // Anna comes first; her husband was married to Clara before her.
  const family = await treeOf([
    [["Anna"], []],
    [["Bert", "Clara"], []],
    [["Anna", "Bert"], []],
  ]);
  const [person = ""] = family.persons.keys();
  const { fans, shown } = layoutSun(family, person, WORDS);
  const drawn = fans.flatMap((fan) => [
    fan.founderId,
    ...fan.partners.map(({ personId }) => personId),
  ]);
  expect(drawn).toHaveLength(family.persons.size);
  expect(new Set(drawn).size).toBe(family.persons.size);
  expect(shown).toBe(family.persons.size);
});
