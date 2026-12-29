import { expect, test } from "bun:test";

import { netsOf } from "../everyone";
import type { Net, NetBox } from "../everyone/draw";
import { groupsOf } from "../everyone/groups";
import { kinOf } from "../everyone/kin";
import type { Item } from "../everyone/order";
import { tracksOf } from "../everyone/tracks";
import type { Bar } from "../everyone/tracks";
import type { Point } from "../joins";
import { treeOf } from "./family-tree";
import type { TestFamily } from "./family-tree";

const WIDTH = 40;
const HEIGHT = 16;

const drawn = async (families: readonly TestFamily[], most = 1) => {
  const snapshot = await treeOf(families);
  const nameOf = (id: string) =>
    snapshot.namesByPerson.get(id)?.[0]?.given ?? "";
  const groups = groupsOf(kinOf(snapshot));
  const nets = netsOf(groups, {
    coupleGap: 15,
    headOf: () => WIDTH / 2,
    heightOf: () => HEIGHT,
    rowGap: 20,
    widthOf: () => WIDTH,
  })(most);
  const boxes = nets.flatMap((net) => net.boxes);
  const lineTo = (name: string) => {
    const child = boxes.find(({ id }) => nameOf(id) === name);
    return nets
      .flatMap((net) => net.lines)
      .find(({ points }) => {
        const [x, y] = points.at(-1) ?? [0, 0];
        return x === (child?.x ?? 0) + WIDTH / 2 && y === child?.y;
      });
  };
  return {
    box: (name: string): NetBox => {
      const found = boxes.find(({ id }) => nameOf(id) === name);
      if (!found) {
        throw new Error(`${name} has no box`);
      }
      return found;
    },
    boxes,
    fromOf: (name: string) =>
      groups.from.get(boxes.find(({ id }) => nameOf(id) === name)?.id ?? ""),
    lineTo,
    names: boxes.map(({ id }) => nameOf(id)).toSorted(),
    nets,
    partnersOf: (name: string) =>
      [...groups.boxes.values()]
        .find(({ id }) => nameOf(id) === name)
        ?.partners.map(nameOf),
  };
};

/** Whether a line joins two partners; the others go to a child. */
const joinsPartners = ({ couples }: Net, id: string): boolean =>
  couples.some(({ first, second }) => id === `${first}+${second}`);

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
const JOINED: readonly TestFamily[] = [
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
  const many: TestFamily[] = [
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

test("lines to partners who are not neighbours never lie on each other", async () => {
  const { lineTo, nets } = await drawn([
    ...["Anna", "Britta", "Clara", "Doris", "Mitte"].map((name): TestFamily => [
      [`Vater${name}`],
      [name],
    ]),
    ...["Anna", "Britta", "Clara", "Doris"].map((name): TestFamily => [
      ["Mitte", name],
      [`Kind${name}`],
    ]),
  ]);
  expect(nets).toHaveLength(1);
  const [net] = nets;
  if (!net) {
    throw new Error("There is no family");
  }
  const under = net.lines.filter(
    ({ id, points }) =>
      joinsPartners(net, id) && points[0]?.[1] !== points[1]?.[1]
  );
  const apart = under.filter(
    ({ points }) => points.length === 4 && points[0]?.[1] === points[3]?.[1]
  );
  expect(apart).toHaveLength(2);
  const [a, b] = apart.map(({ points }) => points);
  expect(a?.[1]?.[1]).not.toBe(b?.[1]?.[1]);
  // The children hang from them, not from the air beside.
  for (const points of [a, b]) {
    const [, from, to] = points ?? [];
    expect(
      net.lines.some(({ from: anchor, id, points: [start] }) => {
        const [x, y] = start ?? [0, 0];
        return (
          !joinsPartners(net, id) &&
          "boxes" in anchor &&
          anchor.boxes.length === 1 &&
          y === from?.[1] &&
          x > from[0] &&
          x < (to?.[0] ?? 0)
        );
      })
    ).toBe(true);
  }
  // Nor do the lines to the children begin at one place.
  const starts = ["Anna", "Britta", "Clara", "Doris"].flatMap(
    (name) => lineTo(`Kind${name}`)?.points[0]?.join(" ") ?? []
  );
  expect(starts).toHaveLength(4);
  expect(new Set(starts).size).toBe(4);
  expect(nets.some(crossesBoxes)).toBe(false);
});

test("children say which partner in the box they are from, a forebear included", async () => {
  const { fromOf, partnersOf } = await drawn([
    [["Alois", "Berta"], ["Carl"]],
    [["Carl", "Dora"], ["Emma"]],
    [["Emma", "Gustav"], ["Hans"]],
    [["Alois", "Emma"], ["Fritz"]],
  ]);
  const partners = partnersOf("Emma") ?? [];
  expect(partners.toSorted()).toEqual(["Alois", "Gustav"]);
  expect(fromOf("Hans")).toBe(partners.indexOf("Gustav") + 1);
  expect(fromOf("Fritz")).toBe(partners.indexOf("Alois") + 1);
  expect(fromOf("Carl")).toBeUndefined();
});

test("a foster family changes neither the line of birth nor the number of a child", async () => {
  const { fromOf, lineTo } = await drawn([
    [["Max", "Anna"], ["Otto"]],
    [["Max", "Berta"], ["Paul"]],
    [["Karl", "Lisa"], ["Paul"], "foster"],
    // The same couple a second time in the file, as foster parents.
    [["Max", "Anna"], ["Otto"], "foster"],
  ]);
  expect(new Set([fromOf("Otto"), fromOf("Paul")])).toEqual(new Set([1, 2]));
  expect(lineTo("Otto")?.loose).toBe(false);
});

/** Something without width at `x`, for a line to begin or end at. */
const itemAt = (x: number): Item => ({
  downs: [],
  flip: null,
  order: 0,
  rank: 0,
  ups: [],
  width: 0,
  x,
});

test("where wishes for the higher line form a ring, none is laid on another", () => {
  // Each line crosses another; only the first must run under the second.
  const spots: readonly (readonly [source: number, targets: number[]])[] = [
    [0, [10, 40]],
    [40, [15, 75]],
    [20, [15]],
  ];
  const bars = spots.map(([source, targets]): Bar => ({
    hops: targets.map((target) => ({
      lower: itemAt(target),
      lowerAt: 0,
      upper: itemAt(source),
      upperAt: 0,
      weight: 1,
    })),
    rank: 0,
    y: 0,
  }));
  tracksOf(bars, 0, 20);
  const [first, second, third] = bars.map(({ y }) => y);
  expect(first).toBeGreaterThan(second ?? 0);
  expect(new Set([first, second, third]).size).toBe(3);
});
