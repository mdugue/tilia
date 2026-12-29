import { beforeAll, describe, expect, test } from "bun:test";

import {
  createLargeDemoTree,
  loadSnapshot,
  openTreeStore,
  parentsOf,
} from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import {
  chooseFold,
  FOLD_SHEETS,
  judgeForms,
  namesOnCreases,
  paperUnder,
} from "../fold";
import type { FoldFit, FoldText } from "../fold";
import { onFoldedSheet } from "../fold-dodge";
import { timelineOnFold } from "../fold-rows";
import type { JoinLine } from "../joins";
import type { PosterKind, PosterPart } from "../kinds";
import { BOX_WIDTH, layoutPoster } from "../layout";
import type { PosterBox, PosterLayout, PosterWords, TreeForm } from "../layout";
import { registerOf } from "../register";
import { AXIS } from "../timeline";
import { WORDS } from "./words";

const FORMS: readonly TreeForm[] = ["staggered", "classic", "sideways"];
/** Every name as long as a real one. */
const NAMED: PosterWords = {
  ...WORDS,
  name: () => "Johann Gottlieb Hartmann",
  shortName: () => "Johann Gottlieb Hartmann",
};

let snapshot: TreeSnapshot;
let home = "";
/** A great-great-grandparent of the home person: someone with descendants. */
let elder = "";

beforeAll(async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const { homePersonId } = await createLargeDemoTree(store, {});
  snapshot = await loadSnapshot(store.db);
  home = homePersonId;
  elder = homePersonId;
  for (let step = 0; step < 4; step += 1) {
    elder = parentsOf(snapshot, elder)[0]?.parentId ?? elder;
  }
}, 60_000);

const tree = (
  part: PosterPart,
  rootId: string,
  generations: number,
  treeForm: TreeForm,
  kind: PosterKind = "tree",
  reach: number | null = null
): PosterLayout =>
  layoutPoster(snapshot, {
    across: false,
    arrangement: "fill",
    colouring: "origin",
    descent: "father",
    emptyFields: false,
    families: false,
    fanForm: "centred",
    generations,
    gone: new Set(),
    include: {
      formerPartners: true,
      infants: true,
      stepChildren: true,
      unnamed: true,
    },
    kind,
    legend: true,
    livingYears: true,
    otherParents: false,
    part,
    period: "auto",
    reach,
    rootId,
    siblings: "full",
    treeForm,
    umfeld: false,
    words: NAMED,
  });

/** The best sheet for a tree, with the drawing as it was and as it goes on it. */
const folded = (
  part: PosterPart,
  rootId: string,
  generations: number,
  text: FoldText = "easy"
): { fit: FoldFit; plain: PosterLayout; placed: PosterLayout } => {
  const forms = FORMS.map((form) => ({
    form,
    layout: tree(part, rootId, generations, form),
  }));
  const { best } = chooseFold(judgeForms(forms), text, "auto");
  const plain = forms.find(({ form }) => form === best?.form)?.layout;
  if (!(best && plain)) {
    throw new Error("No sheet was found");
  }
  return {
    fit: best,
    placed: onFoldedSheet(plain, best, NAMED.width).layout,
    plain,
  };
};

const areaOf = ({ width, height }: FoldFit): number => width * height;

const overlap = (a: PosterBox, b: PosterBox): boolean =>
  a.x < b.x + b.width - 0.1 &&
  b.x < a.x + a.width - 0.1 &&
  a.y < b.y + b.height - 0.1 &&
  b.y < a.y + a.height - 0.1;

const overlaps = (boxes: readonly PosterBox[]): number =>
  boxes.reduce(
    (count, box, index) =>
      count +
      boxes.slice(index + 1).filter((next) => overlap(box, next)).length,
    0
  );

describe("the sheet", () => {
  test("every sheet folds with the cover outside and can be printed", () => {
    for (const { panels, width, height } of FOLD_SHEETS) {
      // Else the panel at the other end stands on its head.
      expect(panels.rows % 2 === 1 || panels.columns % 2 === 0).toBe(true);
      expect(panels.rows * panels.columns).toBeLessThanOrEqual(48);
      expect(Math.min(width, height)).toBeLessThanOrEqual(841);
    }
  });

  test("whole sheets from A2 to A0 fold to the size of a long envelope", () => {
    const whole = FOLD_SHEETS.filter(({ id }) => /^A[012]-(?:up|ac)/u.test(id));
    expect(whole).toHaveLength(6);
    for (const { panels, width, height } of whole) {
      expect(width / panels.columns).toBeWithin(98, 106);
      expect(height / panels.rows).toBeWithin(198, 211);
    }
  });

  test("a very wide tree goes on A0, where its names can be read", () => {
    const layout = {
      ...tree("ancestors", home, 6, "classic"),
      drawingHeight: 1000,
      height: 1000,
      width: 1400,
    };
    const { best } = chooseFold(
      judgeForms([{ form: "classic", layout }]),
      "easy"
    );
    expect(best?.paper.id).toBe("A0-across");
    expect(best?.readability).toBe("good");
  });

  test("a small family goes on a home printer's paper", () => {
    const { fit } = folded("ancestors", home, 3);
    expect(["A4-across", "A4-upright"]).toContain(fit.paper.id);
  });

  test("a larger text and more people take a larger sheet", () => {
    const compact = folded("ancestors", home, 6, "compact").fit;
    const large = folded("ancestors", home, 6, "large").fit;
    expect(areaOf(large)).toBeGreaterThan(areaOf(compact));
    const fewer = folded("ancestors", home, 3).fit;
    const more = folded("ancestors", home, 8).fit;
    expect(areaOf(more)).toBeGreaterThan(areaOf(fewer));
  });

  test("a side that was asked for is kept", () => {
    const forms = [
      { form: "classic", layout: tree("ancestors", home, 4, "classic") },
    ] as const;
    const upright = chooseFold(judgeForms(forms), "easy", "upright").best;
    const across = chooseFold(judgeForms(forms), "easy", "across").best;
    expect(upright?.landscape).toBe(false);
    expect(across?.landscape).toBe(true);
  });

  test("a plan is cut from the smallest paper that holds it", () => {
    expect(paperUnder(420, 594)).toBe("A2");
    expect(paperUnder(840, 594)).toBe("A1");
    expect(paperUnder(1680, 594)).toBeNull();
  });
});

/** How often a line turns. */
const bendsIn = ({ points: line }: JoinLine): number =>
  line.slice(1, -1).filter(([x, y], index) => {
    const [[x0, y0] = [x, y], , [x1, y1] = [x, y]] = line.slice(index);
    return Math.abs((x - x0) * (y1 - y) - (y - y0) * (x1 - x)) > 0.01;
  }).length;

/** How often a line runs through a box. */
const throughBoxes = ({ boxes, lines }: PosterLayout): number =>
  lines.reduce(
    (count, { points: line }) =>
      count +
      boxes.filter((box) =>
        line.some(([x, y], index) => {
          const [toX, toY] = line[index + 1] ?? [x, y];
          return (
            Math.max(x, toX) > box.x + 0.6 &&
            Math.min(x, toX) < box.x + box.width - 0.6 &&
            Math.max(y, toY) > box.y + 0.6 &&
            Math.min(y, toY) < box.y + box.height - 0.6
          );
        })
      ).length,
    0
  );

const isEnd = (box: PosterBox, [x, y]: readonly [number, number]) =>
  x > box.x - 0.7 &&
  x < box.x + box.width + 0.7 &&
  y > box.y - 0.7 &&
  y < box.y + box.height + 0.7;
// A year may step off a crease, but only along its line.
const isByCorner = (
  { x, y }: { x: number; y: number },
  lines: PosterLayout["lines"]
) =>
  lines.some(({ points }) =>
    points.some(
      (point) => Math.abs(point[0] - x) < 8 && Math.abs(point[1] - y) < 0.1
    )
  );

describe("names and creases", () => {
  test.each([
    ["ancestors", 4],
    ["ancestors", 6],
    ["descendants", 4],
    ["both", 4],
  ] as const)(
    "%s over %i generations: hardly a name on a crease, no box over another",
    (part, generations) => {
      const root = part === "ancestors" ? home : elder;
      const { fit, placed, plain } = folded(part, root, generations);
      expect(namesOnCreases(placed, fit, NAMED.width)).toBeLessThanOrEqual(1);
      expect(overlaps(placed.boxes)).toBe(overlaps(plain.boxes));
      expect(placed.boxes).toHaveLength(plain.boxes.length);
    }
  );

  test("boxes in line stay in line, and their band goes with them", () => {
    for (const part of ["ancestors", "both"] as const) {
      const { placed, plain } = folded(part, home, 4);
      for (const axis of ["x", "y"] as const) {
        for (const [index, box] of plain.boxes.entries()) {
          const next = plain.boxes.findIndex(
            (other, at) =>
              at > index &&
              other.generation === box.generation &&
              Math.abs(other[axis] - box[axis]) < 0.01
          );
          if (next !== -1) {
            expect(placed.boxes[next]?.[axis]).toBeCloseTo(
              placed.boxes[index]?.[axis] ?? 0,
              2
            );
          }
        }
      }
      for (const [index, band] of (placed.bands ?? []).entries()) {
        const was = plain.bands?.[index];
        if (band.kind === "column" && was?.kind === "column") {
          const inside = plain.boxes.findIndex(
            ({ x }) =>
              x + BOX_WIDTH / 2 > was.left && x + BOX_WIDTH / 2 < was.right
          );
          expect(band.left - was.left).toBeCloseTo(
            (placed.boxes[inside]?.x ?? 0) - (plain.boxes[inside]?.x ?? 0),
            2
          );
        }
      }
    }
  });

  test("the name of a generation goes where its boxes go", () => {
    let gone = 0;
    for (const form of FORMS) {
      const plain = tree("descendants", elder, 5, form);
      const { best } = chooseFold(
        judgeForms([{ form, layout: plain }]),
        "easy",
        "auto"
      );
      if (!best) {
        throw new Error("No sheet was found");
      }
      const { layout: placed } = onFoldedSheet(plain, best, NAMED.width);
      const axis = form === "sideways" ? "x" : "y";
      const was = new Map(plain.boxes.map((box) => [box.key, box[axis]]));
      for (const [index, row] of (plain.rows ?? []).entries()) {
        const moves = placed.boxes.flatMap((box) =>
          row.boxes.includes(box.key)
            ? [box[axis] - (was.get(box.key) ?? 0)]
            : []
        );
        const [move = 0] = moves;
        const together = moves.every((each) => Math.abs(each - move) < 0.01);
        const label = (placed.rows?.[index]?.[axis] ?? 0) - (row[axis] ?? 0);
        if (together && Math.abs(move) > 0.01) {
          gone += 1;
          // It may step off a crease from there, by less than its own size.
          expect(Math.abs(label - move)).toBeLessThan(
            axis === "x" ? BOX_WIDTH : 5
          );
        }
      }
    }
    expect(gone).toBeGreaterThan(0);
  });

  test("a person in two boxes is kept off the creases by the width of each", () => {
    const { fit, plain } = folded("descendants", elder, 5);
    const [first] = plain.boxes;
    const last = plain.boxes.at(-1);
    const boxes = plain.boxes.map((box) =>
      box === last
        ? { ...box, text: { name: "Ida", partners: [], years: "" } }
        : box
    );
    const placesOf = (all: PosterBox[]) =>
      onFoldedSheet(
        { ...plain, boxes: all },
        fit,
        NAMED.width
      ).layout.boxes.map(({ key, x, y }) => `${key} ${x} ${y}`);
    expect(
      placesOf(
        boxes.map((box) => ({ ...box, personId: first?.personId ?? "" }))
      )
    ).toEqual(placesOf(boxes));
  });

  test("no line gets a bend the poster does not have, and names still keep off the creases", () => {
    const layouts = [
      ...FORMS.map((form) => tree("both", elder, 4, form)),
      ...[4, 6].map((reach) =>
        tree("everyone", home, 6, "classic", "tree", reach)
      ),
    ];
    let [names, before, after] = [0, 0, 0];
    for (const plain of layouts) {
      const { best } = chooseFold(
        judgeForms([{ form: "classic", layout: plain }]),
        "easy"
      );
      if (!best) {
        throw new Error("No sheet was found");
      }
      const { crossed, layout: placed } = onFoldedSheet(
        plain,
        best,
        NAMED.width
      );
      expect(placed.lines.map(bendsIn)).toEqual(plain.lines.map(bendsIn));
      // Nor does one run through a box that it passes by in the poster.
      expect(throughBoxes(placed)).toBe(throughBoxes(plain));
      // A pile keeps its distance from its rail.
      for (const [index, { points: line }] of plain.lines.entries()) {
        const now = placed.lines[index]?.points ?? [];
        const stub = (points: typeof line) =>
          (points.at(-1)?.[0] ?? 0) - (points.at(-2)?.[0] ?? 0);
        if (Math.abs(stub(line)) > 0.1 && Math.abs(stub(line)) < 4) {
          expect(stub(now)).toBeCloseTo(stub(line), 2);
        }
      }
      names += plain.boxes.length;
      before += namesOnCreases(plain, best, NAMED.width);
      after += crossed;
    }
    expect(before / names).toBeGreaterThan(0.15);
    expect(after / names).toBeLessThan(0.06);
  });

  test("lines keep every piece, end at their boxes, and take the wedding years along", () => {
    let [moved, years] = [0, 0];
    for (const form of FORMS) {
      for (const root of [
        home,
        parentsOf(snapshot, home)[0]?.parentId ?? "",
        elder,
      ]) {
        const plain = tree("both", root, 5, form);
        const { best } = chooseFold(
          judgeForms([{ form, layout: plain }]),
          "easy"
        );
        if (!best) {
          throw new Error("No sheet was found");
        }
        const placed = onFoldedSheet(plain, best, NAMED.width).layout;
        for (const [index, { points: line }] of plain.lines.entries()) {
          const now = placed.lines[index]?.points ?? [];
          expect(now).toHaveLength(line.length);
          for (const [at, [x, y]] of line.slice(1).entries()) {
            const [fromX, fromY] = line[at] ?? [x, y];
            const [toX, toY] = now[at + 1] ?? [0, 0];
            const [startX, startY] = now[at] ?? [0, 0];
            expect(Math.sign(Math.round((toX - startX) * 100))).toBe(
              Math.sign(Math.round((x - fromX) * 100))
            );
            expect(Math.sign(Math.round((toY - startY) * 100))).toBe(
              Math.sign(Math.round((y - fromY) * 100))
            );
          }
          for (const at of [0, line.length - 1]) {
            const [was, is] = [line[at], now[at]];
            const box = plain.boxes.findIndex(
              (each) => was && isEnd(each, was)
            );
            const stands = placed.boxes[box];
            if (stands && is) {
              expect(isEnd(stands, is)).toBe(true);
            }
          }
        }
        for (const year of placed.couples ?? []) {
          expect(isByCorner(year, placed.lines)).toBe(true);
          years += 1;
        }
        moved += placed.boxes.filter(
          ({ x, y }, index) =>
            x !== plain.boxes[index]?.x || y !== plain.boxes[index]?.y
        ).length;
      }
    }
    expect(moved).toBeGreaterThan(50);
    expect(years).toBeGreaterThan(20);
  });

  test("in a tree of everyone the lines between partners and to their children go with the boxes", () => {
    const plain = tree("everyone", home, 4, "classic", "tree", 5);
    let stepped = 0;
    for (const text of ["easy", "large"] as const) {
      const { best } = chooseFold(
        judgeForms([{ form: "classic", layout: plain }]),
        text,
        "auto"
      );
      if (!best) {
        throw new Error("No sheet was found");
      }
      const placed = onFoldedSheet(plain, best, NAMED.width).layout;
      const boxOf = new Map(placed.boxes.map((box) => [box.key, box]));
      stepped += placed.boxes.filter(
        (box, index) => box.y !== plain.boxes[index]?.y
      ).length;
      for (const { from: anchor, points: line, to } of placed.lines) {
        for (const [at, [x, y]] of line.entries()) {
          const [lastX, lastY] = line[at - 1] ?? [x, y];
          expect(
            Math.min(Math.abs(x - lastX), Math.abs(y - lastY))
          ).toBeLessThan(0.01);
        }
        const [start] = line;
        const [first, second] = ("boxes" in anchor ? anchor.boxes : []).map(
          (key) => boxOf.get(key)
        );
        if (start && first && second) {
          expect(start[1]).toBeCloseTo(first.y + 8.5, 2);
          expect(start[0]).toBeGreaterThan(Math.min(first.x, second.x));
          expect(start[0]).toBeLessThan(
            Math.max(first.x, second.x) + first.width
          );
          // The partners' own line runs from box to box.
          const from = Math.min(first.x, second.x) + first.width;
          expect(
            placed.lines.some(
              ({ points: [a, b] }) =>
                Math.abs((a?.[0] ?? 0) - from) < 0.01 &&
                Math.abs((a?.[1] ?? 0) - first.y - 8.5) < 0.01 &&
                Math.abs((b?.[1] ?? 0) - first.y - 8.5) < 0.01
            )
          ).toBe(true);
        }
        const end = line.at(-1) ?? [0, 0];
        const last = boxOf.get(to);
        expect(last && isEnd(last, end)).toBe(true);
      }
    }
    expect(stepped).toBeGreaterThan(0);
  });

  test("the boxes had to step aside for that", () => {
    const { fit, plain } = folded("ancestors", home, 4);
    expect(namesOnCreases(plain, fit, NAMED.width)).toBeGreaterThan(0);
  });

  test("the register names the panel a name stands in", () => {
    const { fit, placed } = folded("ancestors", home, 4);
    const { columns, rows } = fit.panels;
    const root = placed.boxes.find(({ role }) => role === "root");
    if (!root) {
      throw new Error("The tree has no root");
    }
    const at = placed.fold ?? fit;
    const x = at.left + (root.x + root.width / 2) * fit.scale;
    const y = at.top + (root.y + 5) * fit.scale;
    const letter = "ABCDEFGHIJKLMNOP"[Math.floor(x / (fit.width / columns))];
    const number = Math.floor(y / (fit.height / rows)) + 1;
    const entry = registerOf(placed, fit.width, fit.height, fit.scale).find(
      ({ personId }) => personId === root.personId
    );
    expect(entry?.squares).toEqual([`${letter}${number}`]);
  });
});

/** A back with a register of `count` names. */

describe("the other kinds", () => {
  test.each([4, 5, 6])(
    "the middle of a fan of %d generations lies in a panel",
    (generations) => {
      const layout = tree("ancestors", home, generations, "classic", "fan");
      const { best } = chooseFold(
        judgeForms([{ form: "classic", layout }]),
        "easy"
      );
      const { fan } = layout;
      if (!(best && fan)) {
        throw new Error("No fan on a sheet");
      }
      const x = best.left + fan.centre.x * best.scale;
      const y = best.top + fan.centre.y * best.scale;
      const wide = best.width / best.panels.columns;
      const high = best.height / best.panels.rows;
      // The name in the middle, 34 mm wide and 18 high at scale 1.
      expect(Math.floor((x - 17 * best.scale) / wide)).toBe(
        Math.floor((x + 17 * best.scale) / wide)
      );
      expect(Math.floor((y - 9 * best.scale) / high)).toBe(
        Math.floor((y + 9 * best.scale) / high)
      );
    }
  );

  test("a crease across runs between two rows of a timeline", () => {
    for (const part of ["ancestors", "descendants"] as const) {
      const layout = tree(
        part,
        part === "ancestors" ? home : elder,
        6,
        "classic",
        "timeline"
      );
      const { best } = chooseFold(
        judgeForms([{ form: "classic", layout }]),
        "easy"
      );
      if (!best) {
        throw new Error("No sheet was found");
      }
      const { crossed, layout: placed } = timelineOnFold(
        layout,
        best,
        WORDS.width
      );
      const { timeline, fold } = placed;
      if (!(timeline && fold)) {
        throw new Error("No timeline on a sheet");
      }
      for (let row = 1; row < best.panels.rows; row += 1) {
        const crease = (row * best.height) / best.panels.rows;
        const rows = ((crease - fold.top) / best.scale - AXIS) / timeline.pitch;
        expect(Math.abs(rows - Math.round(rows))).toBeLessThan(0.01);
      }
      expect(crossed).toBeLessThan(timeline.bars.length / 5);
    }
  });
});

/** Whether `point` lies on a stretch of `line`. */
const isOn = (
  [x, y]: readonly [number, number],
  line: JoinLine | undefined
): boolean =>
  (line?.points ?? []).some(([x1, y1], at, points) => {
    const [x2, y2] = points[at + 1] ?? [x1, y1];
    return (
      x > Math.min(x1, x2) - 0.1 &&
      x < Math.max(x1, x2) + 0.1 &&
      y > Math.min(y1, y2) - 0.1 &&
      y < Math.max(y1, y2) + 0.1
    );
  });

/** The lines of a tree that do not end at the box they name, or do not begin at their box, between their boxes or on their line. */
const looseLines = ({ boxes, lines }: PosterLayout): JoinLine[] => {
  const boxOf = new Map(boxes.map((box) => [box.key, box]));
  const lineOf = new Map(lines.map((line) => [line.id, line]));
  return lines.filter(({ from, points, to }) => {
    const start = points[0] ?? [0, 0];
    const end = points.at(-1) ?? [0, 0];
    const last = boxOf.get(to);
    if (!(last && isEnd(last, end))) {
      return true;
    }
    if ("line" in from) {
      return !isOn(start, lineOf.get(from.line));
    }
    const [one, two] = from.boxes.map((key) => boxOf.get(key));
    if (from.boxes.length === 1) {
      return !(one && isEnd(one, start));
    }
    // Between two boxes, on the way from the one to the other.
    return !(
      one &&
      two &&
      start[0] > Math.min(one.x, two.x) &&
      start[0] < Math.max(one.x, two.x) + one.width &&
      start[1] > Math.min(one.y, two.y) - 0.7 &&
      start[1] < Math.max(one.y + one.height, two.y + two.height) + 0.7
    );
  });
};

test.each(["ancestors", "descendants", "both"] as const)(
  "%s: every line runs between what it names, in the poster and on a plan",
  (part) => {
    for (const generations of [4, 6]) {
      for (const form of FORMS) {
        const root = part === "ancestors" ? home : elder;
        const layout = tree(part, root, generations, form);
        const { best } = chooseFold(judgeForms([{ form, layout }]), "easy");
        if (!best) {
          throw new Error("No sheet was found");
        }
        const { layout: placed } = onFoldedSheet(layout, best, NAMED.width);
        expect(layout.lines.length).toBeGreaterThan(5);
        expect(looseLines(layout)).toEqual([]);
        expect(looseLines(placed)).toEqual([]);
      }
    }
  }
);
