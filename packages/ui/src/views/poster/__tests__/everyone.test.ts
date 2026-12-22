import { expect, test } from "bun:test";

import { importGedcom, loadSnapshot, openTreeStore } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { netsOf } from "../everyone";
import type { Net, NetBox, Point } from "../everyone/draw";
import { groupsOf } from "../everyone/groups";
import { kinOf } from "../everyone/kin";

type Family = readonly [partners: string[], children: string[]];

const WIDTH = 40;
const HEIGHT = 16;

/** A tree in which everyone is called by their name alone. */
const treeOf = async (families: readonly Family[]): Promise<TreeSnapshot> => {
  const names = [...new Set(families.flat().flat())];
  const gedcom = [
    "0 HEAD",
    "1 GEDC",
    "2 VERS 5.5.1",
    "1 CHAR UTF-8",
    ...names.flatMap((name) => [
      `0 @${name}@ INDI`,
      `1 NAME ${name}`,
      ...families.flatMap(([partners, children], index) => [
        ...(children.includes(name) ? [`1 FAMC @F${index}@`] : []),
        ...(partners.includes(name) ? [`1 FAMS @F${index}@`] : []),
      ]),
    ]),
    ...families.flatMap(([[first, second], children], index) => [
      `0 @F${index}@ FAM`,
      ...(first ? [`1 HUSB @${first}@`] : []),
      ...(second ? [`1 WIFE @${second}@`] : []),
      ...children.map((child) => `1 CHIL @${child}@`),
    ]),
    "0 TRLR",
  ].join("\n");
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await importGedcom({ store }, new TextEncoder().encode(gedcom));
  return await loadSnapshot(store.db);
};

const drawn = async (families: readonly Family[], most = 1) => {
  const snapshot = await treeOf(families);
  const nameOf = (id: string) =>
    snapshot.namesByPerson.get(id)?.[0]?.given ?? "";
  const groups = groupsOf(kinOf(snapshot));
  const nets = netsOf(groups, {
    boxWidth: WIDTH,
    heightOf: () => HEIGHT,
    rowGap: 20,
  })(most);
  const boxes = nets.flatMap((net) => net.boxes);
  return {
    box: (name: string): NetBox => {
      const found = boxes.find(({ id }) => nameOf(id) === name);
      if (!found) {
        throw new Error(`${name} has no box`);
      }
      return found;
    },
    boxes,
    names: boxes.map(({ id }) => nameOf(id)).toSorted(),
    nets,
    partnersOf: (name: string) =>
      [...groups.boxes.values()]
        .find(({ id }) => nameOf(id) === name)
        ?.partners.map(nameOf),
  };
};

const overlaps = ({ boxes }: Net): boolean =>
  boxes.some((a, index) =>
    boxes
      .slice(index + 1)
      .some(
        (b) =>
          Math.abs(a.x - b.x) < WIDTH - 0.01 &&
          Math.abs(a.y - b.y) < HEIGHT - 0.01
      )
  );

/** Whether a stretch of a line runs through the inside of a box. */
const runsThrough = ([a, b]: readonly [Point, Point], box: NetBox): boolean =>
  Math.max(a[0], b[0]) > box.x + 0.1 &&
  Math.min(a[0], b[0]) < box.x + WIDTH - 0.1 &&
  Math.max(a[1], b[1]) > box.y + 0.1 &&
  Math.min(a[1], b[1]) < box.y + HEIGHT - 0.1;

const crossesBoxes = ({ boxes, lines }: Net): boolean =>
  lines.some(({ points }) =>
    points.slice(1).some((point, index) => {
      const before = points[index];
      return (
        before !== undefined &&
        boxes.some((box) => runsThrough([before, point], box))
      );
    })
  );

/** Two families joined by a marriage, one of them over three generations. */
const JOINED: readonly Family[] = [
  [["Alois", "Berta"], ["Carl"]],
  [
    ["Carl", "Dora"],
    ["Emil", "Frieda"],
  ],
  [["Georg", "Hanna"], ["Ida"]],
  [
    ["Emil", "Ida"],
    ["Jan", "Kurt", "Lena"],
  ],
];

test("families joined by a marriage are one drawing, the couple side by side", async () => {
  const { box, names, nets, partnersOf } = await drawn(JOINED);
  expect(nets).toHaveLength(1);
  // Whoever has no family of their own in the tree stands in the partner's box.
  expect(partnersOf("Carl")).toEqual(["Dora"]);
  expect(names).toEqual([
    "Alois",
    "Carl",
    "Emil",
    "Frieda",
    "Georg",
    "Ida",
    "Jan",
    "Kurt",
    "Lena",
  ]);
  expect(box("Emil").y).toBe(box("Ida").y);
  expect(Math.abs(box("Emil").x - box("Ida").x)).toBeLessThan(2 * WIDTH);
  // Their parents share a row too, although one family goes further back.
  expect(box("Georg").rank).toBe(box("Carl").rank);
  expect(nets[0]?.couples).toHaveLength(1);
});

test("nothing overlaps and no line runs through a box", async () => {
  const many: Family[] = [
    ...JOINED,
    [
      ["Moritz", "Nora"],
      ["Otto", "Paula", "Quirin"],
    ],
    [
      ["Otto", "Frieda"],
      ["Rosa", "Sven"],
    ],
    [["Paula", "Theo"], ["Udo"]],
    [["Udo", "Lena"], ["Vera"]],
    [["Xaver", "Yvonne"], ["Theo"]],
  ];
  for (const most of [1, 3]) {
    const { nets } = await drawn(many, most);
    expect(nets).toHaveLength(1);
    expect(nets.some(overlaps)).toBe(false);
    expect(nets.some(crossesBoxes)).toBe(false);
  }
});

test("brothers and sisters without a family stand one under the other", async () => {
  const { box } = await drawn(JOINED, 3);
  expect(box("Jan").x).toBe(box("Kurt").x);
  expect(box("Kurt").x).toBe(box("Lena").x);
  expect(new Set([box("Jan").y, box("Kurt").y, box("Lena").y]).size).toBe(3);
});

test("families nothing joins are drawings of their own, siblings without parents included", async () => {
  const { nets } = await drawn([
    ...JOINED,
    [["Willi"], ["Zeno"]],
    [[], ["Anton", "Bruno"]],
  ]);
  expect(
    nets.map(({ boxes }) => boxes.length).toSorted((a, b) => a - b)
  ).toEqual([2, 2, 9]);
  const siblings = nets.find(({ lines }) => lines[0]?.of === null);
  expect(siblings?.lines).toHaveLength(2);
});

test("someone married to a descendant, or entered as their own forebear, still has one place", async () => {
  const married = await drawn([
    [["Alois", "Berta"], ["Carl"]],
    [["Carl", "Dora"], ["Emma"]],
    [["Alois", "Emma"], ["Fritz"]],
  ]);
  expect(married.names).toEqual(["Alois", "Carl", "Emma", "Fritz"]);
  expect(married.box("Emma").rank).toBe(2);
  expect(married.partnersOf("Emma")).toEqual(["Alois"]);

  const looped = await drawn([
    [["Alois"], ["Carl"]],
    [["Carl"], ["Emil"]],
    [["Emil"], ["Alois"]],
  ]);
  expect(looped.names).toEqual(["Alois", "Carl", "Emil"]);
  expect(looped.nets).toHaveLength(1);
});

test("a person with three partners who all have families is joined to each", async () => {
  const { box, nets } = await drawn([
    [["Vater1"], ["Mitte"]],
    [["Vater2"], ["Anna"]],
    [["Vater3"], ["Britta"]],
    [["Vater4"], ["Clara"]],
    [["Mitte", "Anna"], ["Kind1"]],
    [["Mitte", "Britta"], ["Kind2"]],
    [["Mitte", "Clara"], ["Kind3"]],
  ]);
  expect(nets).toHaveLength(1);
  expect(nets[0]?.couples).toHaveLength(3);
  expect(nets.some(overlaps)).toBe(false);
  expect(nets.some(crossesBoxes)).toBe(false);
  expect(
    new Set(["Mitte", "Anna", "Britta", "Clara"].map((name) => box(name).y))
      .size
  ).toBe(1);
});
