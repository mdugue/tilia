import { ahnentafel, birthOf, parentsOf } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import { computeFanLayout } from "../fan/layout/fan";
import type { AhnentafelSlots, FanLayout } from "../fan/layout/types";
import { NAME_SIZE } from "./paper";
import { layoutSun } from "./sun";
import type { SunLayout } from "./sun";

/**
 * Lays a family tree out for a poster, in millimetres at scale 1. Three
 * scopes: the ancestors of a person (the person at the bottom, parents
 * above), the descendants of a person (each with their partners in the same
 * box, children below), or everyone: the descendants of every person who
 * has no parents in the tree, side by side. A tidy layout: every leaf takes
 * the next free column and a box stands centred over the boxes it leads to.
 */
export type PosterScope = "ancestors" | "fan" | "descendants" | "all" | "lines";

export const BOX_WIDTH = 48;
const BASE_HEIGHT = 17;
const PARTNER_HEIGHT = 8;
const GAP_X = 6;
const GAP_Y = 16;
const MAX_ALL_DEPTH = 40;

export interface PosterBox {
  key: string;
  personId: string;
  /** Partners shown in the same box (descendant trees). */
  partners: readonly string[];
  x: number;
  y: number;
  height: number;
  generation: number;
}

export interface PosterLayout {
  boxes: PosterBox[];
  /** Connector polylines, in mm. */
  lines: [number, number][][];
  width: number;
  height: number;
  /** Persons drawn, partners included, each counted once. */
  shown: number;
  /** The ancestors as a fan chart, in its own units (`FAN_MM` mm each). */
  fan?: { layout: FanLayout; slots: AhnentafelSlots };
  /** Every line as a packed sun fan (scope "lines"). */
  sun?: SunLayout;
  /** Height of the smallest name at scale 1, in mm, where it is not `NAME_SIZE`. */
  nameSize?: number;
}

/**
 * Millimetres per unit of the fan chart: its names (11 units) become as
 * large as the names in a box of the tree.
 */
const FAN_NAME_UNITS = 11;
export const FAN_MM = NAME_SIZE / FAN_NAME_UNITS;

/** The ancestors of a person as a fan, the person in the middle. */
const fanPoster = (
  snapshot: TreeSnapshot,
  rootId: string,
  generations: number
): PosterLayout => {
  const slots = ahnentafel(snapshot, rootId, generations);
  const layout = computeFanLayout(slots, generations);
  let smallest = FAN_NAME_UNITS;
  for (const segment of layout.segments) {
    if (segment.personId !== null) {
      for (const line of segment.textPlacement.lines) {
        if (line.role !== "years") {
          smallest = Math.min(smallest, line.fontSize);
        }
      }
    }
  }
  const shown = new Set(slots.filter((id): id is string => id !== null));
  return {
    boxes: [],
    fan: { layout, slots },
    height: layout.bounds.height * FAN_MM,
    lines: [],
    nameSize: smallest * FAN_MM,
    shown: shown.size,
    width: layout.bounds.width * FAN_MM,
  };
};

interface TreeNode {
  personId: string;
  partners: string[];
  children: TreeNode[];
}

const byBirth = (snapshot: TreeSnapshot) => (a: string, b: string) =>
  (birthOf(snapshot, a)?.dateSortMin ?? Number.MAX_SAFE_INTEGER) -
  (birthOf(snapshot, b)?.dateSortMin ?? Number.MAX_SAFE_INTEGER);

const partnersAndChildren = (snapshot: TreeSnapshot, personId: string) => {
  const partners: string[] = [];
  const children: string[] = [];
  for (const familyId of snapshot.familiesByPartner.get(personId) ?? []) {
    for (const partner of snapshot.partnersByFamily.get(familyId) ?? []) {
      if (
        partner.personId !== personId &&
        !partners.includes(partner.personId)
      ) {
        partners.push(partner.personId);
      }
    }
    for (const child of snapshot.childrenByFamily.get(familyId) ?? []) {
      if (!children.includes(child.childId)) {
        children.push(child.childId);
      }
    }
  }
  return { children: children.toSorted(byBirth(snapshot)), partners };
};

const descendantTree = (
  snapshot: TreeSnapshot,
  personId: string,
  depth: number,
  seen: Set<string>
): TreeNode => {
  seen.add(personId);
  const { partners, children } = partnersAndChildren(snapshot, personId);
  for (const partner of partners) {
    seen.add(partner);
  }
  const node: TreeNode = { children: [], partners, personId };
  if (depth <= 1) {
    return node;
  }
  for (const childId of children) {
    // A person met twice (cousins who married) is drawn once.
    if (!seen.has(childId)) {
      node.children.push(descendantTree(snapshot, childId, depth - 1, seen));
    }
  }
  return node;
};

const ancestorTree = (
  snapshot: TreeSnapshot,
  personId: string,
  depth: number,
  seen: Set<string>
): TreeNode => {
  seen.add(personId);
  const node: TreeNode = { children: [], partners: [], personId };
  if (depth <= 1) {
    return node;
  }
  const parents = parentsOf(snapshot, personId)
    .filter(
      (parent) =>
        parent.relation === "biological" || parent.relation === "unknown"
    )
    .toSorted((a, b) => {
      const sexA = snapshot.persons.get(a.parentId)?.sex === "F" ? 1 : 0;
      const sexB = snapshot.persons.get(b.parentId)?.sex === "F" ? 1 : 0;
      return sexA - sexB;
    });
  for (const parent of parents.slice(0, 2)) {
    if (!seen.has(parent.parentId)) {
      node.children.push(
        ancestorTree(snapshot, parent.parentId, depth - 1, seen)
      );
    }
  }
  return node;
};

/**
 * Everyone: the descendants of each person without parents in the tree. A
 * person who married into a line is drawn as a partner there, so roots that
 * are partners of an earlier root are left out.
 */
const everyoneTrees = (snapshot: TreeSnapshot): TreeNode[] => {
  const seen = new Set<string>();
  const roots = [...snapshot.persons.keys()]
    .filter((id) => parentsOf(snapshot, id).length === 0)
    .toSorted(byBirth(snapshot));
  const trees: TreeNode[] = [];
  for (const rootId of roots) {
    if (!seen.has(rootId)) {
      trees.push(descendantTree(snapshot, rootId, MAX_ALL_DEPTH, seen));
    }
  }
  // Whoever is still missing (a loop, a lone person) gets a box of their own.
  for (const id of snapshot.persons.keys()) {
    if (!seen.has(id)) {
      trees.push(descendantTree(snapshot, id, MAX_ALL_DEPTH, seen));
    }
  }
  return trees;
};

const heightOf = (node: TreeNode): number =>
  BASE_HEIGHT + PARTNER_HEIGHT * node.partners.length;

interface Placed {
  node: TreeNode;
  column: number;
  depth: number;
  children: Placed[];
  /**
   * Children without descendants of their own, stacked in one column under
   * the parent instead of side by side (only when everyone is drawn).
   */
  stack: TreeNode[];
  stackColumn: number;
}

const place = (
  node: TreeNode,
  depth: number,
  next: { column: number },
  compact: boolean
): Placed => {
  const leaves = compact
    ? node.children.filter((child) => child.children.length === 0)
    : [];
  const stacked = leaves.length > 1;
  const branches = stacked
    ? node.children.filter((child) => child.children.length > 0)
    : node.children;
  const children = branches.map((child) =>
    place(child, depth + 1, next, compact)
  );
  let stackColumn = -1;
  if (stacked) {
    stackColumn = next.column;
    next.column += 1;
  }
  const columns = children.map((child) => child.column);
  if (stacked) {
    columns.push(stackColumn);
  }
  const stack = stacked ? leaves : [];
  if (columns.length === 0) {
    const { column } = next;
    next.column += 1;
    return { children, column, depth, node, stack, stackColumn };
  }
  const column = (Math.min(...columns) + Math.max(...columns)) / 2;
  return { children, column, depth, node, stack, stackColumn };
};

const walk = (placed: Placed, visit: (item: Placed) => void): void => {
  visit(placed);
  for (const child of placed.children) {
    walk(child, visit);
  }
};

const moved = (
  line: readonly [number, number][],
  dx: number,
  dy: number
): [number, number][] => line.map(([x, y]) => [x + dx, y + dy]);

/** One tree, drawn from (0, 0). */
interface Drawing {
  boxes: PosterBox[];
  lines: [number, number][][];
  width: number;
  height: number;
}

const STEP = BOX_WIDTH + GAP_X;
const STACK_GAP = 4;

/** The boxes of a stack, one under the other, below the parent's row. */
const stackBoxes = (item: Placed, rowTop: number): PosterBox[] => {
  const boxes: PosterBox[] = [];
  let y = rowTop;
  for (const node of item.stack) {
    const height = heightOf(node);
    boxes.push({
      generation: item.depth + 1,
      height,
      key: `${node.personId}:${item.depth + 1}:s${item.stackColumn}`,
      partners: node.partners,
      personId: node.personId,
      x: item.stackColumn * STEP,
      y,
    });
    y += height + STACK_GAP;
  }
  return boxes;
};

/** Lays out one tree; `upward` puts deeper generations above (ancestors). */
const drawTree = (root: Placed, upward: boolean): Drawing => {
  const rowHeights: number[] = [];
  walk(root, ({ node, depth, stack }) => {
    rowHeights[depth] = Math.max(rowHeights[depth] ?? 0, heightOf(node));
    const [first] = stack;
    if (first) {
      rowHeights[depth + 1] = Math.max(
        rowHeights[depth + 1] ?? 0,
        heightOf(first)
      );
    }
  });
  const depths = rowHeights.map((_, depth) => depth);
  const top: number[] = [];
  let cursor = 0;
  for (const depth of upward ? depths.toReversed() : depths) {
    top[depth] = cursor;
    cursor += (rowHeights[depth] ?? 0) + GAP_Y;
  }
  const boxes: PosterBox[] = [];
  const lines: [number, number][][] = [];
  const boxOf = (item: Placed): PosterBox => {
    const boxHeight = heightOf(item.node);
    const rowTop = top[item.depth] ?? 0;
    // Ancestors stand on a common line, descendants hang from one.
    const y = upward
      ? rowTop + (rowHeights[item.depth] ?? 0) - boxHeight
      : rowTop;
    return {
      generation: item.depth,
      height: boxHeight,
      key: `${item.node.personId}:${item.depth}:${item.column}`,
      partners: item.node.partners,
      personId: item.node.personId,
      x: item.column * STEP,
      y,
    };
  };
  walk(root, (item) => {
    const box = boxOf(item);
    boxes.push(box);
    const stacked = stackBoxes(item, top[item.depth + 1] ?? 0);
    boxes.push(...stacked);
    if (item.children.length === 0 && stacked.length === 0) {
      return;
    }
    const kids = item.children.map(boxOf);
    const centre = box.x + BOX_WIDTH / 2;
    if (upward) {
      const mid = (top[item.depth] ?? box.y) - GAP_Y / 2;
      lines.push([
        [centre, box.y],
        [centre, mid],
      ]);
      const xs = kids.map((kid) => kid.x + BOX_WIDTH / 2);
      lines.push([
        [Math.min(...xs, centre), mid],
        [Math.max(...xs, centre), mid],
      ]);
      for (const kid of kids) {
        lines.push([
          [kid.x + BOX_WIDTH / 2, mid],
          [kid.x + BOX_WIDTH / 2, kid.y + kid.height],
        ]);
      }
      return;
    }
    const bottom = box.y + box.height;
    const mid = (top[item.depth + 1] ?? bottom + GAP_Y) - GAP_Y / 2;
    lines.push([
      [centre, bottom],
      [centre, mid],
    ]);
    const xs = kids.map((kid) => kid.x + BOX_WIDTH / 2);
    // A stack hangs from a line in the gap left of its column.
    const rail = item.stackColumn * STEP - GAP_X / 2;
    if (stacked.length > 0) {
      xs.push(rail);
    }
    lines.push([
      [Math.min(...xs, centre), mid],
      [Math.max(...xs, centre), mid],
    ]);
    for (const kid of kids) {
      lines.push([
        [kid.x + BOX_WIDTH / 2, mid],
        [kid.x + BOX_WIDTH / 2, kid.y],
      ]);
    }
    const last = stacked.at(-1);
    if (last) {
      lines.push([
        [rail, mid],
        [rail, last.y + last.height / 2],
      ]);
      for (const kid of stacked) {
        lines.push([
          [rail, kid.y + kid.height / 2],
          [kid.x, kid.y + kid.height / 2],
        ]);
      }
    }
  });
  // Every tree starts at 0; the rail of a first stack stands left of it.
  const shift = GAP_X / 2;
  return {
    boxes: boxes.map((box) => ({ ...box, x: box.x + shift })),
    height: Math.max(0, ...boxes.map((box) => box.y + box.height)),
    lines: lines.map((line) => moved(line, shift, 0)),
    width: Math.max(0, ...boxes.map((box) => box.x + shift + BOX_WIDTH)),
  };
};

/** A wide poster is folded into bands about as wide as a landscape sheet. */
const PAPER_RATIO = Math.SQRT2;
const BAND_GAP = 24;

/**
 * Puts separate trees in bands, left to right and then the next band down,
 * so that everyone fits a sheet that is about as wide as a paper is.
 */
const packBands = (drawings: Drawing[]): Omit<PosterLayout, "shown"> => {
  const area = drawings.reduce(
    (sum, drawing) =>
      sum + (drawing.width + STEP) * (drawing.height + BAND_GAP),
    0
  );
  const widest = Math.max(0, ...drawings.map((drawing) => drawing.width));
  const target = Math.max(widest, Math.sqrt(area * PAPER_RATIO));
  const boxes: PosterBox[] = [];
  const lines: [number, number][][] = [];
  let x = 0;
  let y = 0;
  let bandHeight = 0;
  let width = 0;
  for (const drawing of drawings) {
    if (x > 0 && x + drawing.width > target) {
      x = 0;
      y += bandHeight + BAND_GAP;
      bandHeight = 0;
    }
    for (const box of drawing.boxes) {
      boxes.push({ ...box, x: box.x + x, y: box.y + y });
    }
    for (const line of drawing.lines) {
      lines.push(moved(line, x, y));
    }
    width = Math.max(width, x + drawing.width);
    bandHeight = Math.max(bandHeight, drawing.height);
    x += drawing.width + STEP;
  }
  return { boxes, height: y + bandHeight, lines, width };
};

const withShown = (layout: Omit<PosterLayout, "shown">): PosterLayout => {
  const shown = new Set<string>();
  for (const box of layout.boxes) {
    shown.add(box.personId);
    for (const partner of box.partners) {
      shown.add(partner);
    }
  }
  return { ...layout, shown: shown.size };
};

const single = (tree: TreeNode, upward: boolean): PosterLayout =>
  withShown(drawTree(place(tree, 0, { column: 0 }, false), upward));

/**
 * The paper advice goes by this share of names: the smallest tenth of the
 * fields of a sun fan may stay small, so that the poster does not grow for
 * a few thin slots.
 */
const SUN_ADVICE_SHARE = 0.1;

const sunPoster = (
  snapshot: TreeSnapshot,
  rootId: string,
  unnamed: string
): PosterLayout => {
  const sun = layoutSun(snapshot, rootId, unnamed);
  const index = Math.floor(sun.nameSizes.length * SUN_ADVICE_SHARE);
  return {
    boxes: [],
    height: sun.height,
    lines: [],
    nameSize: sun.nameSizes[index] ?? NAME_SIZE,
    shown: sun.shown,
    sun,
    width: sun.width,
  };
};

export const layoutPoster = (
  snapshot: TreeSnapshot,
  scope: PosterScope,
  rootId: string,
  generations: number,
  unnamed = ""
): PosterLayout => {
  if (scope === "lines") {
    return sunPoster(snapshot, rootId, unnamed);
  }
  if (scope === "all") {
    // Largest trees first, so the bands fill evenly.
    const drawings = everyoneTrees(snapshot)
      .map((tree) => drawTree(place(tree, 0, { column: 0 }, true), false))
      .toSorted((a, b) => b.height - a.height || b.width - a.width);
    return withShown(packBands(drawings));
  }
  if (scope === "fan") {
    return fanPoster(snapshot, rootId, generations);
  }
  if (scope === "ancestors") {
    return single(ancestorTree(snapshot, rootId, generations, new Set()), true);
  }
  return single(
    descendantTree(snapshot, rootId, generations, new Set()),
    false
  );
};
