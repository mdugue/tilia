import { beforeAll, describe, expect, test } from "bun:test";

import {
  createLargeDemoTree,
  loadSnapshot,
  openTreeStore,
  parentsOf,
} from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { chooseFold, FOLD_SHEETS, namesOnCreases, paperUnder } from "../fold";
import type { FoldFit, FoldText, TextMeasure } from "../fold";
import { freePanels, namesLeftOut, wrappedTo } from "../fold-back";
import { onFoldedSheet } from "../fold-dodge";
import { BOX_WIDTH, layoutPoster, textRoomOf } from "../layout";
import type { PosterBox, PosterLayout, PosterPart, TreeForm } from "../layout";
import { registerOf } from "../register";
import { WORDS } from "./words";

const FORMS: readonly TreeForm[] = ["staggered", "classic", "sideways"];
const TEXT: TextMeasure = {
  measure: WORDS.width,
  nameStyle: "full",
  words: { name: () => "Johann Gottlieb Hartmann", years: () => "1800–1870" },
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
  treeForm: TreeForm
): PosterLayout =>
  layoutPoster(snapshot, {
    across: false,
    arrangement: "fill",
    colouring: "origin",
    cut: [],
    descent: "father",
    emptyFields: false,
    families: false,
    fanForm: "centred",
    generations,
    include: {
      formerPartners: true,
      inLawAncestors: true,
      infants: true,
      stepChildren: true,
      unnamed: true,
    },
    kind: "tree",
    legend: true,
    livingYears: true,
    otherParents: false,
    part,
    period: "auto",
    reach: null,
    rootId,
    siblings: "full",
    treeForm,
    umfeld: false,
    words: { ...WORDS, name: () => "Johann Gottlieb Hartmann" },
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
  const { best } = chooseFold(forms, text, "auto");
  const plain = forms.find(({ form }) => form === best?.form)?.layout;
  if (!(best && plain)) {
    throw new Error("No sheet was found");
  }
  return { fit: best, placed: onFoldedSheet(plain, best, TEXT), plain };
};

const areaOf = ({ width, height }: FoldFit): number => width * height;

const overlap = (a: PosterBox, b: PosterBox): boolean =>
  a.x < b.x + BOX_WIDTH - 0.1 &&
  b.x < a.x + BOX_WIDTH - 0.1 &&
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
      expect(panels.rows % 2).toBe(1);
      expect(panels.rows * panels.columns).toBeLessThanOrEqual(48);
      expect(Math.min(width, height)).toBeLessThanOrEqual(841);
    }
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
    const upright = chooseFold([...forms], "easy", "upright").best;
    const across = chooseFold([...forms], "easy", "across").best;
    expect(upright?.landscape).toBe(false);
    expect(across?.landscape).toBe(true);
  });

  test("a plan is cut from the smallest paper that holds it", () => {
    expect(paperUnder(420, 594)).toBe("A2");
    expect(paperUnder(840, 594)).toBe("A1");
    expect(paperUnder(1680, 594)).toBeNull();
  });
});

describe("names and creases", () => {
  test.each([
    ["ancestors", 4],
    ["ancestors", 6],
    ["descendants", 4],
    ["both", 4],
  ] as const)(
    "%s over %i generations: no name on a crease, no box over another",
    (part, generations) => {
      const root = part === "ancestors" ? home : elder;
      const { fit, placed, plain } = folded(part, root, generations);
      expect(namesOnCreases(placed, fit, TEXT)).toBe(0);
      expect(overlaps(placed.boxes)).toBe(overlaps(plain.boxes));
      expect(placed.boxes).toHaveLength(plain.boxes.length);
    }
  );

  test("the boxes had to step aside for that", () => {
    const { fit, plain } = folded("ancestors", home, 4);
    expect(namesOnCreases(plain, fit, TEXT)).toBeGreaterThan(0);
  });

  test("the register names the panel a name stands in", () => {
    const { fit, placed } = folded("ancestors", home, 4);
    const { columns, rows } = fit.panels;
    const root = placed.boxes.find(({ role }) => role === "root");
    if (!root) {
      throw new Error("The tree has no root");
    }
    const at = placed.fold ?? fit;
    const x = at.left + textRoomOf(root).middle * fit.scale;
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
const back = (count: number) => ({
  cover: true,
  register: {
    heading: "Names",
    howTo: "How to",
    lines: Array.from({ length: count }, () => ({
      letter: null,
      name: "A",
      squares: "A1",
      years: "",
    })),
  },
});

describe("the back", () => {
  test("cover and, with an even number of columns, the other end stay free", () => {
    expect(freePanels({ columns: 4, rows: 3 }, true)).toHaveLength(10);
    expect(freePanels({ columns: 3, rows: 3 }, true)).toHaveLength(8);
    expect(freePanels({ columns: 3, rows: 3 }, false)).toHaveLength(9);
  });

  test("names the register has no room for are counted", () => {
    const panels = { columns: 3, rows: 3 };
    expect(namesLeftOut(back(40), panels, 297)).toBe(0);
    expect(namesLeftOut(back(1000), panels, 297)).toBeGreaterThan(0);
  });

  test("a text is broken at its spaces", () => {
    expect(wrappedTo("aa bb cc", 5, (text) => text.length)).toEqual([
      "aa bb",
      "cc",
    ]);
  });
});
