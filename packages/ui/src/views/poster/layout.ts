import { isBiological, isTreatedAsLiving, parentsOf } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import type { Arrangement } from "./arrange";
import type { HueOrder, LegendEntry } from "./colours";
import { cutTree, reachTree } from "./cut";
import { hasSides, layoutFanPoster } from "./fan";
import type { FanForm, FanPoster, FanWords } from "./fan";
import { includeTree } from "./include";
import type { Include, IncludeCounts } from "./include";
import { GUESSED_LETTER, narrowestSplit } from "./metrics";
import type { Measure } from "./metrics";
import { NAME_SIZE } from "./paper";
import type { PosterPeriod } from "./periods";
import { birthKey } from "./rings";
import type { Descent } from "./rings";
import { layoutSun } from "./sun";
import type { SunColouring, SunLayout, SunWords } from "./sun";
import { AXIS, layoutTimeline, TIMELINE_EDGE, TIMELINE_FONT } from "./timeline";
import type { TimelineLayout, TimelineWords } from "./timeline";
import { umfeldRing } from "./umfeld";
import type { UmfeldRing } from "./umfeld";

/**
 * Lays a poster out, in millimetres at scale 1. Four kinds: a family tree
 * of boxes, one round fan around a person, every stem as a fan of its own,
 * and lives on a time axis. Each shows a part of the family: the ancestors
 * of a person, their descendants, both, or everyone, as far as the kind
 * can. The tree is a tidy layout: every leaf takes the next free column and
 * a box stands centred over the boxes it leads to.
 */
export type PosterKind = "tree" | "fan" | "stems" | "timeline";
export type PosterPart = "ancestors" | "descendants" | "both" | "everyone";

export const POSTER_KINDS: readonly PosterKind[] = [
  "tree",
  "fan",
  "stems",
  "timeline",
];

/** The parts each kind can show, the first one where it starts. */
export const POSTER_PARTS: Record<PosterKind, readonly PosterPart[]> = {
  fan: ["ancestors", "descendants", "both"],
  stems: ["everyone"],
  timeline: ["ancestors", "descendants", "everyone"],
  tree: ["ancestors", "descendants", "both", "everyone"],
};

/** Words a layout prints but cannot know itself. */
export interface PosterWords extends SunWords, FanWords, TimelineWords {
  /** In the box of a tree split off: whose child the person is. */
  childOf: (name: string) => string;
  /** In the box of a person whose children are in trees of their own. */
  childrenApart: (count: number) => string;
  /** The name of a person as printed. */
  name: (personId: string) => string;
}

/**
 * Whether what the colours stand for can be chosen: on the stems, and on
 * a timeline of everyone (sides and branches go by the person otherwise).
 */
export const choosesColouring = (kind: PosterKind, part: PosterPart) =>
  kind === "stems" || (kind === "timeline" && part === "everyone");

/** Whether the colours follow each other in time: by time of birth, where chosen. */
export const coloursInTime = (
  kind: PosterKind,
  part: PosterPart,
  colouring: SunColouring
) => choosesColouring(kind, part) && colouring === "born";

/** How the groups of a poster take their colours from the set. */
export const hueOrderOf = (
  kind: PosterKind,
  part: PosterPart,
  colouring: SunColouring
): HueOrder => {
  if (coloursInTime(kind, part, colouring)) {
    return "time";
  }
  // A fan of ancestors is coloured by the grandparents' four sides.
  return kind === "fan" && hasSides(part) ? "sides" : "plain";
};

export interface PosterOptions {
  kind: PosterKind;
  part: PosterPart;
  rootId: string;
  generations: number;
  colouring: SunColouring;
  /** The periods of birth when the colours go by it. */
  period: PosterPeriod;
  descent: Descent;
  /** How the stems are laid on the sheet. */
  arrangement: Arrangement;
  /** Whether the poster names what its colours stand for. */
  legend: boolean;
  /** A fan's children under both parents (`layoutFanPoster`). */
  families: boolean;
  /** Persons past whom the drawing stops (`cutTree`). */
  cut: readonly string[];
  /** Only relatives this many degrees from the person (`reachTree`); null: all. */
  reach: number | null;
  /** Fan: the person's circle on a ring around it. */
  umfeld: boolean;
  /** Fan: how it lies on the sheet (`FanForm`). */
  fanForm: FanForm;
  /** The sheet lies across: a turned fan is fitted to a wide room. */
  across: boolean;
  /** Who comes on besides the line of blood (`includeTree`). */
  include: Include;
  /** The years of the living; off, a living person shows the name only. */
  livingDates: boolean;
  words: PosterWords;
}

/** Told how far a long layout has come, from 0 to 1. */
type Progress = (share: number) => void;

export const BOX_WIDTH = 48;
/** Room inside a box, around its contents. */
export const BOX_PAD = 3;
/** Where a name starts in its box, after the sex dot. */
export const NAME_INSET = BOX_PAD + 3;
/** Room for a name in a box, in mm. */
export const NAME_ROOM = BOX_WIDTH - NAME_INSET - BOX_PAD;

/**
 * A name in a box: on one line where it fits, else in the two lines that
 * leave the wider one narrowest, and smaller where even they do not fit.
 */
export const boxName = (
  text: string,
  measure: Measure
): { lines: string[]; fontSize: number } => {
  const bold = (line: string) => measure(line, true);
  const whole = bold(text);
  const two = whole * NAME_SIZE > NAME_ROOM ? narrowestSplit(text, bold) : null;
  const better = two !== null && two.width < whole;
  const lines = better ? two.lines : [text];
  const widest = better ? two.width : whole;
  return {
    fontSize: Math.min(NAME_SIZE, NAME_ROOM / Math.max(widest, 1)),
    lines,
  };
};
const BASE_HEIGHT = 17;
const PARTNER_HEIGHT = 8;
const NOTE_HEIGHT = 5;
const GAP_X = 6;
const GAP_Y = 16;
const MAX_ALL_DEPTH = 40;

export interface PosterBox {
  key: string;
  personId: string;
  /** Partners shown in the same box (descendant trees). */
  partners: readonly string[];
  /** A line at the foot of the box: where the rest of the family went. */
  note: string | null;
  /** How many persons a cut branch leaves out past this one (`cutTree`). */
  behind?: number;
  /** The lifespan as printed, the count a cut leaves out included. */
  years?: string;
  /** The partners' lifespans as printed, in the order of `partners`. */
  partnerYears?: readonly string[];
  /**
   * Whose child the person is, as the number of the partner in the
   * parent's box (from 1), where the parent had children with several.
   */
  from: number | null;
  x: number;
  y: number;
  height: number;
  generation: number;
}

export interface PosterLayout {
  boxes: PosterBox[];
  /** Connector polylines, in mm. */
  lines: [number, number][][];
  /** Width and height of the drawing, legend included. */
  width: number;
  height: number;
  /** Persons drawn, partners included, each counted once. */
  shown: number;
  /** Blood relatives left out by the reach (`PosterOptions.reach`). */
  left?: number;
  /** How many persons each switch of `PosterOptions.include` is about. */
  included?: IncludeCounts;
  /** Height of every name at scale 1, in mm, smallest first. */
  nameSizes: number[];
  /** What the colours stand for, on the poster: the largest groups, placed
   * at the foot (or in a timeline's corner) by `layoutPoster`. */
  legend: LegendItem[];
  /** Every group with a colour, the largest first, for choosing colours. */
  groups: LegendEntry[];
  /** One fan around a person (kind "fan"). */
  fan?: FanPoster;
  /** Every stem as a packed fan (kind "stems"). */
  sun?: SunLayout;
  /** Lives on a time axis (kind "timeline"). */
  timeline?: TimelineLayout;
  /** The circle of the fan's person on a ring around it. */
  umfeld?: UmfeldRing;
}

export const LEGEND_FONT = 3.2;
const LEGEND_ROW = 6;
const LEGEND_TOP = 8;
const LEGEND_GAP = 7;

/** An entry of the legend, placed: (x, y) is the middle of its dot. */
export interface LegendItem extends LegendEntry {
  x: number;
  y: number;
}

const legendWidth = (entry: LegendEntry): number =>
  LEGEND_FONT * (1.6 + (entry.width ?? entry.label.length * GUESSED_LETTER));

/** The entries in rows as wide as the drawing, each row centred. */
const placeLegend = (
  entries: readonly LegendEntry[],
  width: number,
  top: number
): { items: LegendItem[]; height: number } => {
  const rows: LegendEntry[][] = [[]];
  let used = 0;
  for (const entry of entries) {
    const need = legendWidth(entry) + LEGEND_GAP;
    const row = rows.at(-1);
    if (row && row.length > 0 && used + need > width) {
      rows.push([entry]);
      used = need;
    } else {
      row?.push(entry);
      used += need;
    }
  }
  const items: LegendItem[] = [];
  for (const [index, row] of rows.entries()) {
    let total = LEGEND_GAP * (row.length - 1);
    for (const entry of row) {
      total += legendWidth(entry);
    }
    let x = Math.max(0, (width - total) / 2) + LEGEND_FONT * 0.4;
    for (const entry of row) {
      items.push({ ...entry, x, y: top + LEGEND_TOP + index * LEGEND_ROW });
      x += legendWidth(entry) + LEGEND_GAP;
    }
  }
  return { height: LEGEND_TOP + rows.length * LEGEND_ROW, items };
};

interface TreeNode {
  personId: string;
  partners: string[];
  children: TreeNode[];
  note: string | null;
  /** The number of the parent's partner this child is from, or none. */
  from: number | null;
}

const byBirth = (snapshot: TreeSnapshot) => (a: string, b: string) =>
  birthKey(snapshot, a) - birthKey(snapshot, b);

/**
 * A person's partners, and their children by family: the children of one
 * union together, in order of birth, each with the number of the partner
 * they are from where there are children with more than one.
 */
const partnersAndChildren = (snapshot: TreeSnapshot, personId: string) => {
  const partners: string[] = [];
  const families: { partner: string | null; children: string[] }[] = [];
  const placed = new Set<string>();
  for (const familyId of snapshot.familiesByPartner.get(personId) ?? []) {
    const partner =
      (snapshot.partnersByFamily.get(familyId) ?? []).find(
        (entry) => entry.personId !== personId
      )?.personId ?? null;
    if (partner !== null && !partners.includes(partner)) {
      partners.push(partner);
    }
    const children: string[] = [];
    for (const child of snapshot.childrenByFamily.get(familyId) ?? []) {
      if (!placed.has(child.childId)) {
        placed.add(child.childId);
        children.push(child.childId);
      }
    }
    families.push({ children: children.toSorted(byBirth(snapshot)), partner });
  }
  const withChildren = new Set(
    families
      .filter((family) => family.partner !== null && family.children.length > 0)
      .map((family) => family.partner)
  );
  const numbered = withChildren.size > 1;
  const children = families.flatMap(({ partner, children: ids }) =>
    ids.map((id) => ({
      from: numbered && partner !== null ? partners.indexOf(partner) + 1 : null,
      id,
    }))
  );
  return { children, partners };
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
  const node: TreeNode = {
    children: [],
    from: null,
    note: null,
    partners,
    personId,
  };
  if (depth <= 1) {
    return node;
  }
  for (const { id, from } of children) {
    // A person met twice (cousins who married) is drawn once.
    if (!seen.has(id)) {
      node.children.push({
        ...descendantTree(snapshot, id, depth - 1, seen),
        from,
      });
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
  const node: TreeNode = {
    children: [],
    from: null,
    note: null,
    partners: [],
    personId,
  };
  if (depth <= 1) {
    return node;
  }
  const parents = parentsOf(snapshot, personId)
    .filter((parent) => isBiological(parent.relation))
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

/** The first line of a box's name, from the box's top. */
const NAME_LINE = 5;

/** Where a box's names stand: the person's first, then each partner's. */
export const namesIn = (
  box: PosterBox
): (readonly [string, number, number])[] => [
  [box.personId, box.x + NAME_INSET, box.y + NAME_LINE],
  ...box.partners.map(
    (partner, index) =>
      [
        partner,
        box.x + NAME_INSET,
        box.y + BASE_HEIGHT + index * PARTNER_HEIGHT,
      ] as const
  ),
];

const heightOf = (node: TreeNode): number =>
  BASE_HEIGHT +
  PARTNER_HEIGHT * node.partners.length +
  (node.note === null ? 0 : NOTE_HEIGHT);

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
      from: node.from,
      note: node.note,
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
      from: item.node.from,
      note: item.node.note,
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

type Drawn = Omit<PosterLayout, "shown" | "nameSizes" | "legend" | "groups">;

/**
 * Puts separate trees in bands, left to right and then the next band down,
 * so that everyone fits a sheet that is about as wide as `target`.
 */
const packBands = (drawings: Drawing[], target: number): Drawn => {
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

const shownOf = (boxes: readonly PosterBox[]): number => {
  const shown = new Set<string>();
  for (const box of boxes) {
    shown.add(box.personId);
    for (const partner of box.partners) {
      shown.add(partner);
    }
  }
  return shown.size;
};

const treeLayout = (drawn: Drawn): PosterLayout => ({
  ...drawn,
  groups: [],
  legend: [],
  nameSizes: [NAME_SIZE],
  shown: shownOf(drawn.boxes),
});

const drawOne = (tree: TreeNode, upward: boolean, compact = false) =>
  drawTree(place(tree, 0, { column: 0 }, compact), upward);

/** How wide a tree becomes, in columns. */
const columnsOf = (tree: TreeNode): number => {
  const next = { column: 0 };
  place(tree, 0, next, true);
  return next.column;
};

/**
 * Splits trees wider than `columns` into narrower ones: the widest children
 * of a person go off as trees of their own, until what stays fits. Each such
 * child says whose child it is, and the parent how many went off.
 */
const splitWide = (
  trees: TreeNode[],
  columns: number,
  words: PosterWords
): TreeNode[] => {
  const result: TreeNode[] = [];
  const queue = [...trees];
  for (let tree = queue.shift(); tree; tree = queue.shift()) {
    result.push(tree);
    const pending: TreeNode[] = [tree];
    for (let node = pending.pop(); node; node = pending.pop()) {
      if (columnsOf(node) > columns && node.children.length > 0) {
        const widest = node.children.toSorted(
          (a, b) => columnsOf(b) - columnsOf(a)
        );
        const apart: TreeNode[] = [];
        for (const child of widest) {
          if (columnsOf(node) <= columns) {
            break;
          }
          apart.push(child);
          node.children = node.children.filter((kid) => kid !== child);
        }
        for (const child of apart) {
          child.note = words.childOf(words.name(node.personId));
          queue.push(child);
        }
        node.note = words.childrenApart(apart.length);
      }
      pending.push(...node.children);
    }
  }
  return result;
};

/** Everyone: the trees side by side in bands, the widest split up. */
const everyonePoster = (
  snapshot: TreeSnapshot,
  words: PosterWords
): PosterLayout => {
  const trees = everyoneTrees(snapshot);
  let area = 0;
  for (const tree of trees) {
    const drawing = drawOne(tree, false, true);
    area += (drawing.width + STEP) * (drawing.height + BAND_GAP);
  }
  const target = Math.sqrt(area * PAPER_RATIO);
  const columns = Math.max(4, Math.floor(target / STEP));
  // Largest trees first, so the bands fill evenly.
  const drawings = splitWide(trees, columns, words)
    .map((tree) => drawOne(tree, false, true))
    .toSorted((a, b) => b.height - a.height || b.width - a.width);
  const widest = Math.max(0, ...drawings.map((drawing) => drawing.width));
  return treeLayout(packBands(drawings, Math.max(widest, target)));
};

/**
 * Ancestors above and descendants below one person, like an hourglass:
 * the person's box (with partners) joins both halves.
 */
const hourglass = (
  snapshot: TreeSnapshot,
  rootId: string,
  generations: number
): PosterLayout => {
  const up = drawOne(
    ancestorTree(snapshot, rootId, generations, new Set()),
    true
  );
  const down = drawOne(
    descendantTree(snapshot, rootId, generations, new Set()),
    false
  );
  const upRoot = up.boxes.find((box) => box.generation === 0);
  const downRoot = down.boxes.find((box) => box.generation === 0);
  if (!(upRoot && downRoot)) {
    return treeLayout(down);
  }
  const shiftUp = Math.max(0, downRoot.x - upRoot.x);
  const shiftDown = Math.max(0, upRoot.x - downRoot.x);
  const dy = upRoot.y;
  const boxes = [
    ...up.boxes
      .filter((box) => box !== upRoot)
      .map((box) => ({ ...box, x: box.x + shiftUp })),
    ...down.boxes.map((box) => ({
      ...box,
      x: box.x + shiftDown,
      y: box.y + dy,
    })),
  ];
  const lines = [
    ...up.lines.map((line) => moved(line, shiftUp, 0)),
    ...down.lines.map((line) => moved(line, shiftDown, dy)),
  ];
  return treeLayout({
    boxes,
    height: Math.max(0, ...boxes.map((box) => box.y + box.height)),
    lines,
    width: Math.max(0, ...boxes.map((box) => box.x + BOX_WIDTH)),
  });
};

/** A layout whose legend is not placed yet. */
type Built = Omit<PosterLayout, "legend" | "groups"> & {
  groups: LegendEntry[];
};

/** Groups the legend on a poster names; the panel names every group. */
const LEGEND_MOST = 16;

/** The largest `LEGEND_MOST` groups, in the order they were given. */
const legendEntries = (
  groups: readonly LegendEntry[]
): readonly LegendEntry[] => {
  if (groups.length <= LEGEND_MOST) {
    return groups;
  }
  const largest = new Set(
    groups.toSorted((a, b) => b.persons - a.persons).slice(0, LEGEND_MOST)
  );
  return groups.filter((entry) => largest.has(entry));
};

/** A legend of more than one colour gets a band at the foot. */
/** Room kept between the legend in a timeline's corner and the first life. */
const CORNER_GAP = 6;

/**
 * Where a legend of `entries` fits into the empty corner at the lower left
 * of a timeline (later lives start further right, so the rows at the foot
 * begin late): the legend as a column there, or nothing.
 */
const cornerLegend = (
  timeline: TimelineLayout,
  entries: readonly LegendEntry[]
): LegendItem[] | null => {
  const width = Math.max(...entries.map(legendWidth));
  const height = (entries.length + 1) * LEGEND_ROW;
  const rows = Math.ceil(height / timeline.pitch);
  const firstRow = timeline.rows - rows;
  if (firstRow < 0) {
    return null;
  }
  let free = Number.POSITIVE_INFINITY;
  for (const bar of timeline.bars) {
    if (bar.row >= firstRow) {
      free = Math.min(free, bar.x0);
    }
  }
  for (const link of timeline.links) {
    if (Math.max(link.from, link.to) >= firstRow) {
      free = Math.min(free, link.x);
    }
  }
  if (free - CORNER_GAP - TIMELINE_EDGE < width) {
    return null;
  }
  const top =
    AXIS + firstRow * timeline.pitch + (rows * timeline.pitch - height) / 2;
  return entries.map((entry, index) => ({
    ...entry,
    x: TIMELINE_EDGE + LEGEND_FONT * 0.4,
    y: top + (index + 1) * LEGEND_ROW,
  }));
};

/** A timeline's legend: in its empty corner where it fits, else at its foot. */
export const timelineLegend = (
  timeline: TimelineLayout,
  groups: readonly LegendEntry[]
): { legend: LegendItem[]; height: number } => {
  const entries = legendEntries(groups);
  if (entries.length < 2) {
    return { height: timeline.height, legend: [] };
  }
  const corner = cornerLegend(timeline, entries);
  if (corner) {
    return { height: timeline.height, legend: corner };
  }
  const { items, height } = placeLegend(
    entries,
    timeline.width,
    timeline.height
  );
  return { height: timeline.height + height, legend: items };
};

const withLegend = ({ groups, ...layout }: Built): PosterLayout => {
  if (layout.timeline) {
    return {
      ...layout,
      groups,
      ...timelineLegend(layout.timeline, groups),
    };
  }
  const entries = legendEntries(groups);
  if (entries.length < 2) {
    return { ...layout, groups, legend: [] };
  }
  const { items, height } = placeLegend(entries, layout.width, layout.height);
  return { ...layout, groups, height: layout.height + height, legend: items };
};

const treePoster = (snapshot: TreeSnapshot, options: PosterOptions) => {
  const { part, rootId, generations, words } = options;
  if (part === "everyone") {
    return everyonePoster(snapshot, words);
  }
  if (part === "both") {
    return hourglass(snapshot, rootId, generations);
  }
  if (part === "ancestors") {
    return treeLayout(
      drawOne(ancestorTree(snapshot, rootId, generations, new Set()), true)
    );
  }
  return treeLayout(
    drawOne(descendantTree(snapshot, rootId, generations, new Set()), false)
  );
};

const fanPoster = (snapshot: TreeSnapshot, options: PosterOptions): Built => {
  const part = options.part === "everyone" ? "both" : options.part;
  const fan = layoutFanPoster(
    snapshot,
    options.rootId,
    part,
    options.generations,
    options.words,
    options.families,
    options.fanForm,
    options.across
  );
  const ring = options.umfeld
    ? umfeldRing(snapshot, options.rootId, fan, options.words.name, (text) =>
        options.words.width(text)
      )
    : null;
  return {
    boxes: [],
    fan,
    height: ring?.height ?? fan.height,
    groups: fan.legend,
    lines: [],
    nameSizes: fan.nameSizes,
    shown: fan.shown + (ring?.entries.length ?? 0),
    ...(ring ? { umfeld: ring } : {}),
    width: ring?.width ?? fan.width,
  };
};

const sunPoster = (
  snapshot: TreeSnapshot,
  options: PosterOptions,
  onProgress?: Progress
): Built => {
  const sun = layoutSun(
    snapshot,
    options.rootId,
    options.words,
    options,
    onProgress
  );
  return {
    boxes: [],
    height: sun.height,
    groups: sun.legend,
    lines: [],
    nameSizes: sun.nameSizes,
    shown: sun.shown,
    sun,
    width: sun.width,
  };
};

const timelinePoster = (
  snapshot: TreeSnapshot,
  options: PosterOptions
): Built => {
  const part = options.part === "both" ? "everyone" : options.part;
  const timeline = layoutTimeline(
    snapshot,
    options.rootId,
    part,
    options.words,
    options
  );
  return {
    boxes: [],
    height: timeline.height,
    groups: timeline.legend,
    lines: [],
    nameSizes: [TIMELINE_FONT],
    shown: timeline.shown,
    timeline,
    width: timeline.width,
  };
};

const BUILDERS: Record<
  PosterKind,
  (
    snapshot: TreeSnapshot,
    options: PosterOptions,
    onProgress?: Progress
  ) => Built
> = {
  fan: fanPoster,
  stems: sunPoster,
  timeline: timelinePoster,
  tree: treePoster,
};

export const layoutPoster = (
  snapshot: TreeSnapshot,
  options: PosterOptions,
  onProgress?: Progress
): PosterLayout => {
  const included = includeTree(
    snapshot,
    options.rootId,
    options.include,
    options.part !== "everyone" && options.kind !== "stems"
  );
  const reached = reachTree(included.snapshot, options.rootId, options.reach);
  const { snapshot: shown, hidden } = cutTree(
    reached.snapshot,
    options.rootId,
    options.cut
  );
  const years =
    hidden.size === 0 && options.livingDates
      ? options.words.years
      : (personId: string) => {
          const own =
            options.livingDates || !isTreatedAsLiving(snapshot, personId)
              ? options.words.years(personId)
              : "";
          const behind = hidden.get(personId);
          if (behind === undefined) {
            return own;
          }
          return own ? `${own} · +${behind}` : `+${behind}`;
        };
  const laid = BUILDERS[options.kind](
    shown,
    { ...options, words: { ...options.words, years } },
    onProgress
  );
  const boxes =
    years === options.words.years
      ? laid.boxes
      : laid.boxes.map((box) => {
          const behind = hidden.get(box.personId);
          return {
            ...box,
            ...(behind === undefined ? {} : { behind }),
            partnerYears: box.partners.map((id) => years(id)),
            years: years(box.personId),
          };
        });
  // A name too long for its box is set smaller: the paper advice counts it so.
  const built =
    boxes.length > 0
      ? {
          ...laid,
          boxes,
          nameSizes: boxes
            .map(
              (box) =>
                boxName(options.words.name(box.personId), options.words.width)
                  .fontSize
            )
            .toSorted((a, b) => a - b),
        }
      : laid;
  const groups = built.groups.map((entry) => ({
    ...entry,
    width: options.words.width(entry.label),
  }));
  if (!options.legend) {
    return {
      ...built,
      groups,
      included: included.counts,
      left: reached.left,
      legend: [],
    };
  }
  return {
    ...withLegend({ ...built, groups }),
    included: included.counts,
    left: reached.left,
  };
};
