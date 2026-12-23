import { beforeAll, expect, test } from "bun:test";

import { createDemoTree, loadSnapshot, openTreeStore } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { coverPictureOf } from "../cover-picture";
import { INCLUDE_ALL } from "../include";
import type { PosterKind } from "../kinds";
import { layoutPoster } from "../layout";
import { WORDS } from "./words";

let snapshot: TreeSnapshot;
let home = "";

beforeAll(async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const { homePersonId } = await createDemoTree(store, {});
  snapshot = await loadSnapshot(store.db);
  home = homePersonId;
});

const layoutOf = (kind: PosterKind) =>
  layoutPoster(snapshot, {
    across: false,
    arrangement: "fill",
    colouring: "origin",
    descent: "father",
    emptyFields: false,
    families: false,
    fanForm: "centred",
    generations: 4,
    gone: new Set<string>(),
    include: INCLUDE_ALL,
    kind,
    legend: true,
    livingYears: true,
    otherParents: false,
    part: kind === "tree" || kind === "fan" ? "ancestors" : "everyone",
    period: "auto",
    reach: null,
    rootId: home,
    siblings: "none",
    treeForm: "classic",
    umfeld: false,
    words: WORDS,
  });

/** How many shapes a path draws. */
const shapesIn = (path: string): number => path.split("M").length - 1;

test("the cover shows every box, life and field of its own plan", () => {
  const tree = layoutOf("tree");
  expect(shapesIn(coverPictureOf(tree).shapes)).toBe(tree.boxes.length);
  expect(shapesIn(coverPictureOf(tree).lines)).toBe(tree.lines.length);
  const timeline = layoutOf("timeline");
  expect(shapesIn(coverPictureOf(timeline).shapes)).toBe(
    timeline.timeline?.bars.length ?? 0
  );
  for (const kind of ["fan", "stems"] as const) {
    expect(shapesIn(coverPictureOf(layoutOf(kind)).shapes)).toBeGreaterThan(10);
  }
});

test("no two kinds of plan look alike on their covers", () => {
  const pictures = (["tree", "fan", "stems", "timeline"] as const).map(
    (kind) => coverPictureOf(layoutOf(kind)).shapes
  );
  expect(new Set(pictures).size).toBe(4);
});
