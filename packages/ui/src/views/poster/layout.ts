import {
  isBiological,
  isTreatedAsLiving,
  parentsOf,
  unionStartOf,
} from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import { yearOfEvent } from "../../lib/event-year";
import { portraitOf as personPortrait } from "../../lib/face-frame";
import type { FaceFrame } from "../../lib/face-frame";
import type { Arrangement } from "./arrange";
import { OTHER, SIDES } from "./colours";
import type { HueOrder, LegendEntry } from "./colours";
import { cutTree, reachTree } from "./cut";
import { hasSides, layoutFanPoster } from "./fan";
import type { FanForm, FanPoster, FanWords } from "./fan";
import { countsAmong, INCLUDE_ALL, INCLUDE_KEYS, includeTree } from "./include";
import type { Include, IncludeCounts, IncludedTree } from "./include";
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
  /** A generation of a tree: "Großeltern" for 2, "Enkel" for -2. */
  generation: (generation: number) => string;
  /**
   * What the labels of sides, branches and stems begin with, where a
   * language puts the name last ("Vorfahren von"): said once in a legend.
   */
  leads: readonly string[];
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
  // Ancestors are coloured by the grandparents' four sides, on every kind.
  return (kind === "fan" || kind === "tree" || kind === "timeline") &&
    hasSides(part)
    ? "sides"
    : "plain";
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
  /** On a fan, the fields of unknown ancestors left empty rather than out. */
  emptyFields: boolean;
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
  livingYears: boolean;
  /** Tree: the person's brothers and sisters beside them. */
  siblings: SiblingMode;
  /** With half-siblings, the parent they do not share beside the one they do. */
  otherParents: boolean;
  /** Tree: how the generations lie on the sheet. */
  treeForm: TreeForm;
  /** Tree: each person's portrait at the head of their box, where there is one. */
  portraits?: boolean;
  words: PosterWords;
}

/** Told how far a long layout has come, from 0 to 1. */
type Progress = (share: number) => void;

export const BOX_WIDTH = 48;
/** Room inside a box, around its contents. */
export const BOX_PAD = 3;
/** Room for a name in a box, in mm: names stand in the middle of it. */
export const NAME_ROOM = BOX_WIDTH - 2 * BOX_PAD;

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
const GAP_Y = 20;
const MAX_ALL_DEPTH = 40;

export interface PosterBox {
  key: string;
  personId: string;
  /**
   * The colour group: a grandparent's side above the person, a child's
   * branch below, `OTHER` where neither (the person, everyone).
   */
  hue: number;
  /** A parent's box takes the blend of the two sides above it. */
  pair?: readonly [number, number];
  /** The person the tree is about, or one of their siblings. */
  role?: "root" | "sibling";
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
  /** The person's portrait, where portraits are shown. */
  portrait?: string;
  /** How the portrait lies in its circle, where the person has a region on it. */
  portraitFrame?: FaceFrame;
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
  /** A tree: lines from one parent to the person's half-siblings, dashed. */
  halfLines?: [number, number][][];
  /** Parents in a tree, with the year they married between them. */
  couples?: Couple[];
  /** The generations of a tree, named in the margin. */
  rows?: RowLabel[];
  /** A tree: every other generation's band, laid faintly under it. */
  bands?: Band[];
  /** Width and height of the drawing, legend included. */
  width: number;
  height: number;
  /** Persons drawn, partners included, each counted once. */
  shown: number;
  /** Blood relatives left out by the reach (`PosterOptions.reach`). */
  left?: number;
  /**
   * How many persons each switch of `PosterOptions.include` is about on
   * this poster: of those it would show with every switch on.
   */
  included?: IncludeCounts;
  /** Height of every name at scale 1, in mm, smallest first. */
  nameSizes: number[];
  /** What the colours stand for, on the poster: the largest groups, placed
   * at the foot (or in a timeline's corner) by `layoutPoster`. */
  legend: LegendItem[];
  /**
   * The legend as it stands at the foot of a sheet, where its entries all
   * begin alike: those words once, then each entry without them.
   */
  footLegend?: LegendEntry[];
  /** Every group with a colour, the largest first, for choosing colours. */
  groups: LegendEntry[];
  /**
   * Height the legend adds under the drawing, in mm at scale 1; 0 or absent
   * where it stands inside the drawing or there is none. A poster sets
   * such a legend at the foot of its sheet instead (`sheetPlan`).
   */
  foot?: number;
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
  hue: number;
  pair?: readonly [number, number];
  partners: string[];
  children: TreeNode[];
  note: string | null;
  /** The number of the parent's partner this child is from, or none. */
  from: number | null;
  /** Room a name on two lines takes beyond one, above the partners (`roomForNames`). */
  extra?: number;
  /** The person's portrait, a picture's data address, where portraits are shown. */
  portrait?: string;
  portraitFrame?: FaceFrame;
}

/** A portrait and how it lies in its circle. */
interface Pictured {
  portrait: string;
  portraitFrame?: FaceFrame;
}

const picturedOf = (node: Partial<Pictured>): Partial<Pictured> => ({
  ...(node.portrait ? { portrait: node.portrait } : {}),
  ...(node.portraitFrame ? { portraitFrame: node.portraitFrame } : {}),
});

/** Lines of a box's name, as `boxName` sets them in tree-art. */
export const NAME_LEADING = 1.2;

/**
 * A name set on two lines pushes the partners under it further down, so a
 * box with partners grows by that line.
 */
const roomForNames = (
  node: TreeNode,
  words: PosterWords,
  portraitOf: (personId: string) => Pictured | null
): TreeNode => {
  const children = node.children.map((child) =>
    roomForNames(child, words, portraitOf)
  );
  const pictured = portraitOf(node.personId) ?? {};
  if (node.partners.length === 0) {
    return { ...node, ...pictured, children };
  }
  const { lines, fontSize } = boxName(words.name(node.personId), words.width);
  return {
    ...node,
    ...pictured,
    children,
    extra: (lines.length - 1) * fontSize * NAME_LEADING,
  };
};

/** The round portrait at the head of a box, and the room it takes, in mm. */
export const PORTRAIT_SIZE = 11;
export const PORTRAIT_ROOM = PORTRAIT_SIZE + 2;

/** A person's portrait as the tree shows it: their main picture's thumbnail. */
const portraitsIn =
  (snapshot: TreeSnapshot, shown: boolean) =>
  (personId: string): Pictured | null => {
    if (!shown) {
      return null;
    }
    const found = personPortrait(snapshot, personId);
    return found
      ? {
          portrait: found.source,
          ...(found.frame ? { portraitFrame: found.frame } : {}),
        }
      : null;
  };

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

/**
 * A person's descendants. Below the person each child begins a branch of
 * its own colour, from `firstBranch` on; deeper down a branch keeps it.
 */
const descendantTree = (
  snapshot: TreeSnapshot,
  personId: string,
  depth: number,
  seen: Set<string>,
  hue = OTHER,
  firstBranch: number | null = null
): TreeNode => {
  seen.add(personId);
  const { partners, children } = partnersAndChildren(snapshot, personId);
  for (const partner of partners) {
    seen.add(partner);
  }
  const node: TreeNode = {
    children: [],
    from: null,
    hue,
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
      const branch =
        firstBranch === null ? hue : firstBranch + node.children.length;
      node.children.push({
        ...descendantTree(snapshot, id, depth - 1, seen, branch),
        from,
      });
    }
  }
  return node;
};

/** The two parents in Kekulé order: father first, mother second. */
const twoParents = (snapshot: TreeSnapshot, personId: string) =>
  parentsOf(snapshot, personId)
    .filter((parent) => isBiological(parent.relation))
    .toSorted((a, b) => {
      const sexA = snapshot.persons.get(a.parentId)?.sex === "F" ? 1 : 0;
      const sexB = snapshot.persons.get(b.parentId)?.sex === "F" ? 1 : 0;
      return sexA - sexB;
    })
    .slice(0, 2);

/**
 * A person's ancestors, by Kekulé number: each grandparent's line takes
 * the colour of its side (as on the fan), a parent the blend of the two
 * sides above.
 */
const ancestorTree = (
  snapshot: TreeSnapshot,
  personId: string,
  depth: number,
  seen: Set<string>,
  sosa = 1,
  generation = 0
): TreeNode => {
  seen.add(personId);
  const index = sosa - 2 ** generation;
  const node: TreeNode = {
    children: [],
    from: null,
    hue: generation >= 2 ? Math.floor(index / 2 ** (generation - 2)) : OTHER,
    note: null,
    partners: [],
    personId,
  };
  if (depth <= 1) {
    return node;
  }
  const parents = twoParents(snapshot, personId);
  for (const [order, parent] of parents.entries()) {
    const mother =
      parents.length === 1
        ? snapshot.persons.get(parent.parentId)?.sex === "F"
        : order === 1;
    if (!seen.has(parent.parentId)) {
      node.children.push(
        ancestorTree(
          snapshot,
          parent.parentId,
          depth - 1,
          seen,
          sosa * 2 + (mother ? 1 : 0),
          generation + 1
        )
      );
    }
  }
  const [first, second] = node.children;
  if (generation === 1 && first) {
    node.pair = [first.hue, second?.hue ?? first.hue];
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
  [
    box.personId,
    box.x + BOX_WIDTH / 2,
    box.y + NAME_LINE + (box.portrait ? PORTRAIT_ROOM : 0),
  ],
  ...box.partners.map(
    (partner, index) =>
      [
        partner,
        box.x + BOX_WIDTH / 2,
        // Counted up from the foot, since a name on two lines makes the box taller.
        box.y +
          box.height -
          (box.note === null ? 0 : NOTE_HEIGHT) -
          (box.partners.length - index) * PARTNER_HEIGHT,
      ] as const
  ),
];

const heightOf = (node: TreeNode): number =>
  BASE_HEIGHT +
  (node.portrait ? PORTRAIT_ROOM : 0) +
  (node.extra ?? 0) +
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

/**
 * Two parents side by side, and where the line between them runs; `text`
 * is what is written there (the year they married), once it is known.
 */
export interface Couple {
  first: string;
  second: string;
  x: number;
  y: number;
  text?: string;
}

/** One tree, drawn from (0, 0). */
interface Drawing {
  boxes: PosterBox[];
  couples: Couple[];
  lines: [number, number][][];
  halfLines?: [number, number][][];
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
      generation: -(item.depth + 1),
      height,
      key: `${node.personId}:${item.depth + 1}:s${item.stackColumn}`,
      from: node.from,
      hue: node.hue,
      note: node.note,
      partners: node.partners,
      personId: node.personId,
      ...picturedOf(node),
      x: item.stackColumn * STEP,
      y,
    });
    y += height + STACK_GAP;
  }
  return boxes;
};

/** Columns of a staggered tree, half a box apart. */
const HALF_STEP = STEP / 2 + 1;
/** Room between the two half rows of a staggered generation. */
const SUB_GAP = 4;

/**
 * Which half row each box of a staggered tree takes: the first where it
 * does not touch the box before it, so neighbours alternate up and down.
 */
const halfRows = (root: Placed, columnStep: number): Map<Placed, number> => {
  const byDepth: Placed[][] = [];
  walk(root, (item) => {
    (byDepth[item.depth] ??= []).push(item);
  });
  const rowOf = new Map<Placed, number>();
  for (const items of byDepth) {
    const ends: number[] = [];
    for (const item of (items ?? []).toSorted((a, b) => a.column - b.column)) {
      const x = item.column * columnStep;
      const free = ends.findIndex((end) => end + STEP <= x + 0.01);
      const row = free === -1 ? ends.length : free;
      ends[row] = x;
      rowOf.set(item, row);
    }
  }
  return rowOf;
};

/**
 * Lays out one tree; `upward` puts deeper generations above (ancestors).
 * `staggered` sets the columns half a box apart, and where neighbours of a
 * generation would touch, every other one stands in a second half row.
 */
const drawTree = (
  root: Placed,
  upward: boolean,
  staggered = false
): Drawing => {
  const columnStep = staggered ? HALF_STEP : STEP;
  const halfRowOf = staggered
    ? halfRows(root, columnStep)
    : new Map<Placed, number>();
  const boxHeights: number[] = [];
  const rowHeights: number[] = [];
  walk(root, (item) => {
    const { node, depth, stack } = item;
    boxHeights[depth] = Math.max(boxHeights[depth] ?? 0, heightOf(node));
    const [first] = stack;
    if (first) {
      boxHeights[depth + 1] = Math.max(
        boxHeights[depth + 1] ?? 0,
        heightOf(first)
      );
    }
  });
  const halves: number[] = [];
  for (const [item, row] of halfRowOf) {
    halves[item.depth] = Math.max(halves[item.depth] ?? 0, row);
  }
  for (const [depth, height] of boxHeights.entries()) {
    const extra = halves[depth] ?? 0;
    rowHeights[depth] = (height ?? 0) + extra * ((height ?? 0) + SUB_GAP);
  }
  const depths = rowHeights.map((_, depth) => depth);
  const top: number[] = [];
  let cursor = 0;
  for (const depth of upward ? depths.toReversed() : depths) {
    top[depth] = cursor;
    cursor += (rowHeights[depth] ?? 0) + GAP_Y;
  }
  const boxes: PosterBox[] = [];
  const lines: [number, number][][] = [];
  const couples: Couple[] = [];
  const boxOf = (item: Placed): PosterBox => {
    const boxHeight = heightOf(item.node);
    const half =
      (halfRowOf.get(item) ?? 0) * ((boxHeights[item.depth] ?? 0) + SUB_GAP);
    const rowTop = (top[item.depth] ?? 0) + half;
    const slot = boxHeights[item.depth] ?? 0;
    // Ancestors stand on a common line, descendants hang from one.
    const y = upward ? rowTop + slot - boxHeight : rowTop;
    return {
      // Above the person counts up, below down.
      generation: upward ? item.depth : -item.depth,
      height: boxHeight,
      key: `${item.node.personId}:${item.depth}:${item.column}`,
      from: item.node.from,
      hue: item.node.hue,
      ...(item.node.pair ? { pair: item.node.pair } : {}),
      note: item.node.note,
      partners: item.node.partners,
      personId: item.node.personId,
      ...picturedOf(item.node),
      x: item.column * columnStep,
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
      // One line from the child up to each parent, bent round twice.
      const mid = (top[item.depth] ?? box.y) - GAP_Y / 2;
      for (const kid of kids) {
        const x = kid.x + BOX_WIDTH / 2;
        lines.push([
          [centre, box.y],
          [centre, mid],
          [x, mid],
          [x, kid.y + kid.height],
        ]);
      }
      const [father, mother] = kids;
      if (father && mother) {
        couples.push({
          first: father.personId,
          second: mother.personId,
          x: centre,
          y: mid,
        });
      }
      return;
    }
    const bottom = box.y + box.height;
    const mid = (top[item.depth + 1] ?? bottom + GAP_Y) - GAP_Y / 2;
    // A stack hangs from a line in the gap left of its column.
    const rail = item.stackColumn * STEP - GAP_X / 2;
    for (const kid of kids) {
      const x = kid.x + BOX_WIDTH / 2;
      lines.push([
        [centre, bottom],
        [centre, mid],
        [x, mid],
        [x, kid.y],
      ]);
    }
    if (stacked.length > 0) {
      lines.push([
        [centre, bottom],
        [centre, mid],
        [rail, mid],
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
  const drawn = shifted(
    { boxes, couples, height: 0, lines, width: 0 },
    GAP_X / 2
  );
  return { ...drawn, ...extentOf(drawn.boxes) };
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

const drawOne = (
  tree: TreeNode,
  upward: boolean,
  compact = false,
  staggered = false
) => drawTree(place(tree, 0, { column: 0 }, compact), upward, staggered);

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
  words: PosterWords,
  portraitOf: (personId: string) => Pictured | null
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
    .map((tree) => drawOne(roomForNames(tree, words, portraitOf), false, true))
    .toSorted((a, b) => b.height - a.height || b.width - a.width);
  const widest = Math.max(0, ...drawings.map((drawing) => drawing.width));
  return treeLayout(packBands(drawings, Math.max(widest, target)));
};

/**
 * Ancestors above and descendants below one person, like an hourglass:
 * the person's box (with partners) joins both halves.
 */
const hourglass = (
  upTree: TreeNode,
  downTree: TreeNode,
  staggered: boolean
): Drawing => {
  const up = drawOne(upTree, true, false, staggered);
  const down = drawOne(downTree, false, false, staggered);
  const upRoot = up.boxes.find((box) => box.generation === 0);
  const downRoot = down.boxes.find((box) => box.generation === 0);
  if (!(upRoot && downRoot)) {
    return down;
  }
  const rootAt = up.boxes.indexOf(upRoot);
  const top = shifted(up, Math.max(0, downRoot.x - upRoot.x));
  const bottom = shifted(down, Math.max(0, upRoot.x - downRoot.x), upRoot.y);
  const boxes = [
    ...top.boxes.filter((_, index) => index !== rootAt),
    ...bottom.boxes,
  ];
  return {
    boxes,
    couples: top.couples,
    lines: [...top.lines, ...bottom.lines],
    ...extentOf(boxes),
  };
};

/** How far a set of boxes reaches to the right and down. */
const extentOf = (
  boxes: readonly PosterBox[]
): { height: number; width: number } => {
  let height = 0;
  let width = 0;
  for (const box of boxes) {
    height = Math.max(height, box.y + box.height);
    width = Math.max(width, box.x + BOX_WIDTH);
  }
  return { height, width };
};

/** Moves a whole drawing by (dx, dy). */
const shifted = (drawing: Drawing, dx: number, dy = 0): Drawing => ({
  boxes: drawing.boxes.map((box) => ({ ...box, x: box.x + dx, y: box.y + dy })),
  couples: drawing.couples.map((couple) => ({
    ...couple,
    x: couple.x + dx,
    y: couple.y + dy,
  })),
  halfLines: drawing.halfLines?.map((line) => moved(line, dx, dy)),
  height: drawing.height + dy,
  lines: drawing.lines.map((line) => moved(line, dx, dy)),
  width: drawing.width + dx,
});

/** The parents a person was born to (an unknown tie counts as one). */
const bornTo = (snapshot: TreeSnapshot, personId: string): Set<string> =>
  new Set(
    parentsOf(snapshot, personId)
      .filter((parent) => isBiological(parent.relation))
      .map((parent) => parent.parentId)
  );

/**
 * The person's brothers and sisters, born to the same parents as the
 * person, in order of birth: those born before and those born after.
 * Step-children of the family are left to `otherFamiliesOf`.
 */
const siblingsOf = (
  snapshot: TreeSnapshot,
  personId: string
): { before: string[]; after: string[] } => {
  const parents = bornTo(snapshot, personId);
  const children = new Set<string>([personId]);
  for (const link of snapshot.familiesByChild.get(personId) ?? []) {
    for (const child of snapshot.childrenByFamily.get(link.familyId) ?? []) {
      const theirs = bornTo(snapshot, child.childId);
      if ([...parents].every((parent) => theirs.has(parent))) {
        children.add(child.childId);
      }
    }
  }
  const order = [...children].toSorted(byBirth(snapshot));
  const at = order.indexOf(personId);
  return { after: order.slice(at + 1), before: order.slice(0, at) };
};

/** Where a sibling's line leaves the person's, past the bend of the line. */
const SIBLING_JOIN = 3;
/** How far above the person's row a half-sibling's own line runs. */
const HALF_DROP = GAP_Y / 4;

/** One other family of a parent: the partner it was with, and its children. */
interface OtherFamily {
  partnerId: string | null;
  children: string[];
}

/**
 * The families of one parent, each with the children born to that parent
 * who are not the person's full brothers and sisters (`own`), in order of
 * birth: the person's half-brothers and half-sisters on that side.
 */
const otherFamiliesOf = (
  snapshot: TreeSnapshot,
  parentId: string,
  own: ReadonlySet<string>
): OtherFamily[] => {
  const families: OtherFamily[] = [];
  for (const familyId of snapshot.familiesByPartner.get(parentId) ?? []) {
    const children = (snapshot.childrenByFamily.get(familyId) ?? [])
      .map((child) => child.childId)
      .filter((id) => !own.has(id) && bornTo(snapshot, id).has(parentId))
      .toSorted(byBirth(snapshot));
    if (children.length === 0) {
      continue;
    }
    const partner = (snapshot.partnersByFamily.get(familyId) ?? []).find(
      (each) => each.personId !== parentId
    );
    families.push({ children, partnerId: partner?.personId ?? null });
  }
  return families;
};

/** Which brothers and sisters stand beside the person on a tree. */
export const SIBLING_MODES = ["none", "full", "all"] as const;
export type SiblingMode = (typeof SIBLING_MODES)[number];

/** A box beside the tree: a brother or sister, or the other parent of half-siblings. */
const asideBox = (
  personId: string,
  at: { x: number; y: number; generation: number; kind: string }
): PosterBox => ({
  from: null,
  generation: at.generation,
  height: BASE_HEIGHT,
  hue: OTHER,
  key: `${personId}:${at.kind}`,
  note: null,
  partners: [],
  personId,
  role: "sibling",
  x: at.x,
  y: at.y,
});

/** A brother or sister of the person, drawn in the person's row. */
const siblingBox = (
  root: PosterBox,
  personId: string,
  offset: number
): PosterBox =>
  asideBox(personId, {
    generation: 0,
    kind: "sibling",
    x: root.x + offset * STEP,
    y: root.y,
  });

/** Where the line of a couple of a parent and their other partner runs, below them. */
const COUPLE_DROP = 4;

/**
 * Half-siblings, further out on the side of the parent they share; with
 * `otherParents` the parent they do not share beside that one.
 */
const halfSiblingsAround = (
  drawing: Drawing,
  snapshot: TreeSnapshot,
  rootId: string,
  otherParents: boolean,
  around: {
    root: PosterBox;
    before: string[];
    after: string[];
    drawn: Set<string>;
    taken: { left: number; right: number };
  }
): { halves: PosterBox[]; halfLines: [number, number][][] } => {
  const { root, before, after, drawn, taken } = around;
  const centre = root.x + BOX_WIDTH / 2;
  const mid = root.y - GAP_Y / 2;
  const halves: PosterBox[] = [];
  const halfLines: [number, number][][] = [];
  const own = new Set([rootId, ...before, ...after]);
  const low = root.y - HALF_DROP;
  // Columns of the parents' row already taken, to set other parents beside them.
  const parentRow = drawing.boxes.filter((box) => box.generation === 1);
  const freeAt = (x: number) =>
    parentRow.every((box) => Math.abs(box.x - x) >= STEP - 0.01);
  for (const [index, parent] of twoParents(snapshot, rootId).entries()) {
    const box = drawing.boxes.find(
      (each) => each.personId === parent.parentId && each.generation === 1
    );
    const parentCentre = box ? box.x + BOX_WIDTH / 2 : centre;
    const towards = Math.sign(parentCentre - centre) || (index === 0 ? -1 : 1);
    const side = towards < 0 ? "left" : "right";
    const top = box ? box.y + box.height : mid;
    const families = otherFamiliesOf(snapshot, parent.parentId, own);
    for (const family of families) {
      const children = family.children.filter((id) => !drawn.has(id));
      if (children.length === 0) {
        continue;
      }
      // Where the line to these children starts: the parent alone, or
      // the middle between the parent and the other parent beside them.
      let from = parentCentre + (towards * BOX_WIDTH) / 4;
      let start = top;
      const { partnerId } = family;
      if (box && otherParents && partnerId && !drawn.has(partnerId)) {
        let x = box.x + towards * STEP;
        while (!freeAt(x)) {
          x += towards * STEP;
        }
        const partner = asideBox(partnerId, {
          generation: 1,
          kind: "other-parent",
          x,
          y: box.y,
        });
        parentRow.push(partner);
        halves.push(partner);
        drawn.add(partnerId);
        const join = Math.max(top, box.y + BASE_HEIGHT) + COUPLE_DROP;
        const partnerCentre = x + BOX_WIDTH / 2;
        halfLines.push([
          [from, top],
          [from, join],
          [partnerCentre, join],
          [partnerCentre, box.y + BASE_HEIGHT],
        ]);
        from = (from + partnerCentre) / 2;
        start = join;
      }
      for (const id of towards < 0 ? children.toReversed() : children) {
        taken[side] += 1;
        const sibling = siblingBox(root, id, towards * taken[side]);
        halves.push(sibling);
        drawn.add(id);
        const x = sibling.x + BOX_WIDTH / 2;
        halfLines.push([
          [from, start],
          [from, low],
          [x, low],
          [x, sibling.y],
        ]);
      }
    }
  }
  return { halfLines, halves };
};

/**
 * The person's siblings in the person's row, older ones to the left and
 * younger ones to the right, each on the line that comes down from the
 * parents. With "all", half-siblings stand further out on the side of the
 * parent they share, on a dashed line; with `otherParents` the parent they
 * do not share stands beside that parent, further out in the parents' row,
 * and the dashed line comes down from the two of them.
 */
const withSiblings = (
  drawing: Drawing,
  snapshot: TreeSnapshot,
  rootId: string,
  mode: SiblingMode,
  otherParents: boolean
): Drawing => {
  const root = drawing.boxes.find((box) => box.role === "root");
  if (!root || mode === "none") {
    return drawing;
  }
  const drawn = new Set(drawing.boxes.map((box) => box.personId));
  const { before, after } = siblingsOf(snapshot, rootId);
  const left = before.filter((id) => !drawn.has(id)).toReversed();
  const right = after.filter((id) => !drawn.has(id));
  const siblings = [
    ...left.map((id, index) => siblingBox(root, id, -(index + 1))),
    ...right.map((id, index) => siblingBox(root, id, index + 1)),
  ];
  const centre = root.x + BOX_WIDTH / 2;
  const mid = root.y - GAP_Y / 2;
  // From where the person's own line has bent toward that side.
  const lines = siblings.map((box): [number, number][] => {
    const x = box.x + BOX_WIDTH / 2;
    return [
      [centre + Math.sign(x - centre) * SIBLING_JOIN, mid],
      [x, mid],
      [x, box.y],
    ];
  });
  const { halves, halfLines } =
    mode === "all"
      ? halfSiblingsAround(drawing, snapshot, rootId, otherParents, {
          after,
          before,
          drawn,
          root,
          taken: { left: left.length, right: right.length },
        })
      : { halfLines: [], halves: [] };
  if (siblings.length === 0 && halves.length === 0) {
    return drawing;
  }
  const boxes = [...drawing.boxes, ...siblings, ...halves];
  const leftmost = Math.min(0, ...boxes.map((box) => box.x));
  return shifted(
    {
      ...drawing,
      boxes,
      halfLines: [...(drawing.halfLines ?? []), ...halfLines],
      lines: [...drawing.lines, ...lines],
      width: Math.max(drawing.width, ...boxes.map((box) => box.x + BOX_WIDTH)),
    },
    -leftmost
  );
};

/** Size of a generation's name in the margin, in mm. */
export const ROW_FONT = 3.4;
/** Room between the generations' names and the tree. */
const ROW_GAP = 8;
/** Room between the letters of a generation's name, in mm. */
export const ROW_SPACING = 0.15;
/** How wide a small capital is against a capital (a safe guess for the faces we use). */
const SMALL_CAP_WIDTH = 0.82;

/** How wide a generation's name is drawn: in small capitals, spaced. */
const rowWidth = (label: string, words: PosterWords): number =>
  words.width(label.toLocaleUpperCase()) * ROW_FONT * SMALL_CAP_WIDTH +
  label.length * ROW_SPACING;

/** The stretch one generation takes on the sheet. */
export type Band =
  | {
      kind: "row" | "column";
      left: number;
      top: number;
      right: number;
      bottom: number;
    }
  | {
      kind: "ring";
      x: number;
      y: number;
      inner: number;
      outer: number;
      /** Ancestors' half above the person, descendants' below. */
      up: boolean;
    };

/** A generation's name beside its row ("Großeltern"). */
export interface RowLabel {
  label: string;
  /** The middle of the row's boxes. */
  y: number;
  /** A tree lying on its side names its columns above them, centred here. */
  x?: number;
}

/**
 * The generations named in the margin left of the tree, and as much room
 * on the right, so the tree stays under the middle of the title.
 */
const withRows = (
  drawing: Drawing,
  words: PosterWords
): { drawing: Drawing; rows: RowLabel[] } => {
  const rows = rowsOf(drawing.boxes);
  rows.delete(0);
  if (rows.size < 2) {
    return { drawing, rows: [] };
  }
  const labels = [...rows].map(([generation, { top, bottom }]) => ({
    label: words.generation(generation),
    // Ancestors stand on a line, descendants hang from one.
    y: generation > 0 ? bottom - BASE_HEIGHT / 2 : top + BASE_HEIGHT / 2,
  }));
  const gutter =
    Math.max(...labels.map(({ label }) => rowWidth(label, words))) + ROW_GAP;
  const aside = shifted(drawing, gutter);
  return {
    drawing: { ...aside, width: aside.width + gutter },
    rows: labels,
  };
};

/** How a tree's boxes are drawn: filled with their colour, ringed in it, or the names alone. */
export const BOX_STYLES = ["filled", "outlined", "text"] as const;
export type BoxStyle = (typeof BOX_STYLES)[number];

/** How a tree's generations lie on the sheet. */
export const TREE_FORMS = ["classic", "staggered", "sideways", "arc"] as const;
export type TreeForm = (typeof TREE_FORMS)[number];

/** Each generation's band from top to bottom, by generation. */
const rowsOf = (boxes: readonly PosterBox[]) => {
  const rows = new Map<number, { top: number; bottom: number }>();
  for (const box of boxes) {
    const row = rows.get(box.generation);
    rows.set(box.generation, {
      bottom: Math.max(
        row?.bottom ?? Number.NEGATIVE_INFINITY,
        box.y + box.height
      ),
      top: Math.min(row?.top ?? Number.POSITIVE_INFINITY, box.y),
    });
  }
  return rows;
};

/** A piecewise straight map through `knots` ([from, to], `from` rising). */
const through =
  (knots: readonly (readonly [number, number])[]) =>
  (value: number): number => {
    const [first] = knots;
    const last = knots.at(-1);
    if (!(first && last)) {
      return value;
    }
    if (value <= first[0]) {
      return first[1] + (value - first[0]) * Math.sign(last[1] - first[1] || 1);
    }
    for (let index = 1; index < knots.length; index += 1) {
      const [a, fa] = knots[index - 1] ?? first;
      const [b, fb] = knots[index] ?? last;
      if (value <= b) {
        return b === a ? fb : fa + ((value - a) / (b - a)) * (fb - fa);
      }
    }
    return last[1] + (value - last[0]) * Math.sign(last[1] - first[1] || 1);
  };

/**
 * The room a drawing has on a sheet lying across, between title and legend,
 * as width to height: a tree wider than this leaves paper empty above and
 * below it.
 */
const SHEET_ACROSS = 1.75;
/** The gaps between a tree's generations grow at most this much. */
const MOST_AIR = 2.6;

/**
 * A wide tree with few generations would stand as a low strip on its sheet:
 * its generations move apart, the boxes as they are, until it fills a sheet
 * lying across or its gaps are `MOST_AIR` times as high.
 */
const aired = (drawing: Drawing): Drawing => {
  const wanted = drawing.width / SHEET_ACROSS;
  if (drawing.height >= wanted || drawing.boxes.length === 0) {
    return drawing;
  }
  // The stretches of the height that boxes stand in, merged.
  const spans: [number, number][] = [];
  for (const box of drawing.boxes.toSorted((a, b) => a.y - b.y)) {
    const last = spans.at(-1);
    if (last && box.y <= last[1]) {
      last[1] = Math.max(last[1], box.y + box.height);
    } else {
      spans.push([box.y, box.y + box.height]);
    }
  }
  let solid = 0;
  for (const [top, bottom] of spans) {
    solid += bottom - top;
  }
  const first = spans[0]?.[0] ?? 0;
  const last = spans.at(-1)?.[1] ?? drawing.height;
  const gaps = last - first - solid;
  if (gaps <= 0) {
    return drawing;
  }
  const rest = drawing.height - (last - first);
  const air = Math.min(MOST_AIR, (wanted - solid - rest) / gaps);
  if (air <= 1) {
    return drawing;
  }
  const knots: [number, number][] = [];
  let to = first;
  let before = first;
  for (const [top, bottom] of spans) {
    to += (top - before) * air;
    knots.push([top, to]);
    to += bottom - top;
    knots.push([bottom, to]);
    before = bottom;
  }
  const down = through(knots);
  const lowered = (line: [number, number][]): [number, number][] =>
    line.map(([x, y]) => [x, down(y)]);
  return {
    ...drawing,
    boxes: drawing.boxes.map((box) => ({ ...box, y: down(box.y) })),
    couples: drawing.couples.map((couple) => ({
      ...couple,
      y: down(couple.y),
    })),
    ...(drawing.halfLines ? { halfLines: drawing.halfLines.map(lowered) } : {}),
    height: down(drawing.height),
    lines: drawing.lines.map(lowered),
  };
};

/** Room between two columns of a tree lying on its side. */
const COLUMN_GAP = 14;
/** Room between two boxes one under the other in a column. */
const SLOT_GAP = 4;

/** Where a generation's column starts when the tree lies on its side. */
const columnOf = (generation: number) => -generation * (BOX_WIDTH + COLUMN_GAP);

/**
 * Lays a drawn tree on its side: every generation a column, ancestors to
 * the left of the person and descendants to the right, so the tree reads
 * from the oldest to the youngest like a line of text. Positions along a row
 * become positions down a column, as close as the tallest box lets them;
 * every line is turned with the boxes.
 */
const onItsSide = (drawing: Drawing): Drawing => {
  const rows = rowsOf(drawing.boxes);
  const generations = [...rows.keys()].toSorted((a, b) => a - b);
  // Top of a row is its column's left edge, its bottom the right edge.
  const knots = generations
    .toSorted((a, b) => b - a)
    .flatMap((generation): [number, number][] => {
      const row = rows.get(generation);
      const left = columnOf(generation);
      return row
        ? [
            [row.top, left],
            [row.bottom, left + BOX_WIDTH],
          ]
        : [];
    });
  const across = through(knots);
  const tallest = Math.max(
    BASE_HEIGHT,
    ...drawing.boxes.map((box) => box.height)
  );
  // Boxes of a row stand a column step apart; down a column, a box apart.
  const down = (tallest + SLOT_GAP) / STEP;
  const turn = ([x, y]: readonly [number, number]): [number, number] => [
    across(y),
    x * down,
  ];
  const boxes = drawing.boxes.map((box) => ({
    ...box,
    x: columnOf(box.generation),
    y: (box.x + BOX_WIDTH / 2) * down - box.height / 2,
  }));
  return framed({
    boxes,
    couples: drawing.couples.map((couple) => {
      const [x, y] = turn([couple.x, couple.y]);
      return { ...couple, x, y };
    }),
    halfLines: drawing.halfLines?.map((line) => line.map(turn)),
    height: 0,
    lines: drawing.lines.map((line) => line.map(turn)),
    width: 0,
  });
};

/** Moves a drawing so that it starts at (0, 0) and measures it anew. */
const framed = (drawing: Drawing): Drawing => {
  // Loops, not Math.min(...spread): a big tree has more points than an
  // engine takes as arguments.
  const points = [...drawing.lines, ...(drawing.halfLines ?? [])].flat();
  let left = Number.POSITIVE_INFINITY;
  let top = Number.POSITIVE_INFINITY;
  let right = Number.NEGATIVE_INFINITY;
  let bottom = Number.NEGATIVE_INFINITY;
  for (const box of drawing.boxes) {
    left = Math.min(left, box.x);
    top = Math.min(top, box.y);
    right = Math.max(right, box.x + BOX_WIDTH);
    bottom = Math.max(bottom, box.y + box.height);
  }
  for (const [x, y] of points) {
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x);
    bottom = Math.max(bottom, y);
  }
  return {
    ...shifted(drawing, -left, -top),
    height: bottom - top,
    width: right - left,
  };
};

/** Lines are bent along arcs in steps this long. */
const ARC_STEP = 2;
/** A curve to a parent is drawn in this many straight pieces. */
const CURVE_PIECES = 24;

/** Room left free around a corner, so the drawing can round it. */
const CORNER_ROOM = 6;

/**
 * Points along a polyline no further apart than `step`, except right at its
 * corners, which keep a straight piece on both sides to be rounded.
 */
const finely = (
  line: readonly [number, number][],
  step: number
): [number, number][] => {
  const [first] = line;
  if (!first) {
    return [];
  }
  const points: [number, number][] = [[first[0], first[1]]];
  const last = line.length - 1;
  for (let index = 1; index <= last; index += 1) {
    const [ax, ay] = line[index - 1] ?? first;
    const [bx, by] = line[index] ?? first;
    const length = Math.hypot(bx - ax, by - ay);
    const from = index > 1 ? CORNER_ROOM : 0;
    const to = index < last ? length - CORNER_ROOM : length;
    for (let along = from + step; along < to; along += step) {
      const t = along / length;
      points.push([ax + (bx - ax) * t, ay + (by - ay) * t]);
    }
    points.push([bx, by]);
  }
  return points;
};

/** The direction from the middle of the arcs out through a point. */
const outwardOf = ([x, y]: readonly [number, number]) => {
  const length = Math.hypot(x, y) || 1;
  return [x / length, y / length] as const;
};

const centreX = (box: PosterBox) => box.x + BOX_WIDTH / 2;

/**
 * Turns as near the wanted ones as they can be, in order, at least `gap`
 * apart and within ±`edge`: the least squares fit (pooling neighbours that
 * crowd each other), as wanted turns minus their place in the row must
 * rise.
 */
const spreadOut = (
  wanted: readonly number[],
  gap: number,
  edge: number
): number[] => {
  const count = wanted.length;
  const room = Math.max(0, 2 * edge - (count - 1) * gap);
  const low = -edge;
  const high = low + room;
  const pools: { sum: number; size: number }[] = [];
  for (const [index, turn] of wanted.entries()) {
    pools.push({ size: 1, sum: turn - index * gap });
    for (;;) {
      const last = pools.at(-1);
      const before = pools.at(-2);
      if (
        !(last && before) ||
        before.sum / before.size <= last.sum / last.size
      ) {
        break;
      }
      pools.pop();
      before.sum += last.sum;
      before.size += last.size;
    }
  }
  const spread: number[] = [];
  for (const pool of pools) {
    const level = Math.min(high, Math.max(low, pool.sum / pool.size));
    for (let index = 0; index < pool.size; index += 1) {
      spread.push(level + spread.length * gap);
    }
  }
  return spread;
};

/**
 * Sets the generations on half circles round the person: ancestors above,
 * descendants below, each generation further out, the boxes upright. A row
 * becomes an arc, which is longer than the row under it, so the outer
 * generations find room without the sheet growing as wide.
 */
const onArcs = (drawing: Drawing): Drawing => {
  const root = drawing.boxes.find((box) => box.role === "root");
  if (!root) {
    return drawing;
  }
  const rows = rowsOf(drawing.boxes);
  const rootX = centreX(root);
  // Keep a little off the horizon, so no box lies beside the person.
  const sweep = Math.PI * 0.9;
  // Each side spreads its boxes over the whole sweep, as a fan does: the
  // middle of their span straight out from the person, the ends at its
  // edges, so a lopsided tree does not leave half the arc empty.
  const spanOf = (sign: number) => {
    const xs = drawing.boxes
      .filter((box) => box.generation * sign > 0)
      .map(centreX);
    const low = Math.min(rootX, ...xs);
    const high = Math.max(rootX, ...xs);
    return { middle: (low + high) / 2, wide: (high - low) / sweep };
  };
  // Each generation's radius: a steady step further out, so the rings stay
  // evenly apart however uneven the tree, and long enough for its boxes.
  const radiiOf = (sign: number) => {
    const found: [number, number][] = [];
    let radius = root.height / 2;
    for (let generation = sign; rows.has(generation); generation += sign) {
      const row = drawing.boxes.filter((box) => box.generation === generation);
      const tallest = Math.max(...row.map((box) => box.height));
      radius = Math.max(
        radius + STEP,
        radius + tallest + GAP_Y,
        ((row.length - 1) * (BOX_WIDTH + SLOT_GAP)) / sweep
      );
      found.push([generation, radius]);
    }
    return found;
  };
  // A side whose generations lie further out than its widest box needs
  // turns less, so its outermost radius becomes its reach.
  const arcSide = (sign: number) => {
    const found = radiiOf(sign);
    const { middle, wide } = spanOf(sign);
    const reach = Math.max(1, wide, found.at(-1)?.[1] ?? 0);
    return { found, middle, reach };
  };
  const up = arcSide(1);
  const down = arcSide(-1);
  const radii = new Map<number, number>([[0, 0], ...up.found, ...down.found]);
  const turnOf = (x: number, upward: boolean) => {
    const side = upward ? up : down;
    return (x - side.middle) / side.reach;
  };
  // On its ring each box keeps as near its turn as it can while its
  // neighbours keep their distance; the turn each moved by is carried
  // along the row to the lines that start there.
  const shiftOf = new Map<number, (x: number) => number>();
  for (const [generation] of rows) {
    if (generation === 0) {
      continue;
    }
    const row = drawing.boxes
      .filter((box) => box.generation === generation)
      .toSorted((a, b) => centreX(a) - centreX(b));
    const wanted = row.map((box) => turnOf(centreX(box), generation > 0));
    const given = spreadOut(
      wanted,
      (BOX_WIDTH + SLOT_GAP) / (radii.get(generation) ?? 1),
      sweep / 2
    );
    const knotsOfRow = row.map((box, index): [number, number] => [
      centreX(box),
      (given[index] ?? 0) - (wanted[index] ?? 0),
    ]);
    const shiftAt = through(knotsOfRow);
    const left = knotsOfRow[0]?.[0] ?? 0;
    const right = knotsOfRow.at(-1)?.[0] ?? 0;
    // Past the row's ends a point moves as the end box does.
    shiftOf.set(generation, (x) => shiftAt(Math.min(right, Math.max(left, x))));
  }
  // A point between two rows moves with the row nearer the person, where
  // the line it belongs to starts.
  const rowsByTop = [...rows].toSorted(([, a], [, b]) => a.top - b.top);
  const rowAt = (y: number): number => {
    let best = 0;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (const [generation, row] of rowsByTop) {
      const distance = y < row.top ? row.top - y : Math.max(0, y - row.bottom);
      const nearer =
        distance < bestDistance - 0.01 ||
        (Math.abs(distance - bestDistance) <= 0.01 &&
          Math.abs(generation) < Math.abs(best));
      if (nearer) {
        best = generation;
        bestDistance = distance;
      }
    }
    return best;
  };
  const angleOf = (x: number, y: number, upward: boolean) => {
    const shift = shiftOf.get(rowAt(y))?.(x) ?? 0;
    const turn = turnOf(x, upward) + shift;
    return upward ? Math.PI / 2 - turn : (Math.PI * 3) / 2 + turn;
  };
  // Rows of the drawing map to their radius, the gaps between in proportion.
  const knots = [...rows]
    .toSorted(([, a], [, b]) => a.top - b.top)
    .flatMap(([generation, row]): [number, number][] => {
      const radius = radii.get(generation) ?? 0;
      const signed = generation >= 0 ? radius : -radius;
      return [
        [row.top, signed],
        [row.bottom, signed],
      ];
    });
  const radial = through(knots);
  const rootY = root.y + root.height / 2;
  const bend = ([x, y]: readonly [number, number]): [number, number] => {
    const signed = radial(y);
    if (Math.abs(signed) < 0.01) {
      return [x - rootX, y - rootY];
    }
    const radius = Math.abs(signed);
    const angle = angleOf(x, y, signed > 0);
    return [Math.cos(angle) * radius, -Math.sin(angle) * radius];
  };
  const boxes = drawing.boxes.map((box) => {
    if (box.generation === 0) {
      return { ...box, x: box.x - rootX, y: box.y - rootY };
    }
    const [x, y] = bend([centreX(box), box.y + box.height / 2]);
    return { ...box, x: x - BOX_WIDTH / 2, y: y - box.height / 2 };
  });
  const bent = (line: readonly [number, number][]) =>
    finely(line, ARC_STEP).map(bend);
  // A line between generations runs straight out from the child to where
  // the parents part, then curves to each parent, arriving straight on.
  const curved = (line: readonly [number, number][]) => {
    const [start, part, , end] = line;
    if (line.length !== 4 || !(start && part && end)) {
      return bent(line);
    }
    const trunk = finely([start, part], ARC_STEP).map(bend);
    const from = bend(part);
    const to = bend(end);
    const reach = Math.abs(Math.hypot(...to) - Math.hypot(...from)) / 2;
    const [ox, oy] = outwardOf(from);
    const [ix, iy] = outwardOf(to);
    const c1: [number, number] = [from[0] + ox * reach, from[1] + oy * reach];
    const c2: [number, number] = [to[0] - ix * reach, to[1] - iy * reach];
    const pieces = CURVE_PIECES;
    const curve = Array.from({ length: pieces }, (_, index) => {
      const t = (index + 1) / pieces;
      const u = 1 - t;
      const a = u * u * u;
      const b = 3 * u * u * t;
      const c = 3 * u * t * t;
      const d = t * t * t;
      return [
        a * from[0] + b * c1[0] + c * c2[0] + d * to[0],
        a * from[1] + b * c1[1] + c * c2[1] + d * to[1],
      ] as [number, number];
    });
    return [...trunk, ...curve];
  };
  return framed({
    boxes,
    couples: drawing.couples.map((couple) => {
      const [x, y] = bend([couple.x, couple.y]);
      return { ...couple, x, y };
    }),
    halfLines: drawing.halfLines?.map(bent),
    height: 0,
    lines: drawing.lines.map(curved),
    width: 0,
  });
};

/** How large a drawing comes out on a sheet of A proportions, either way up. */
const onSheet = ({ width, height }: Drawing) => {
  const w = Math.max(width, 1);
  const h = Math.max(height, 1);
  return Math.max(
    Math.min(Math.SQRT2 / w, 1 / h),
    Math.min(1 / w, Math.SQRT2 / h)
  );
};

/** Columns of a tree on its side are named above them. */
const COLUMN_HEAD = 8;

/** A band runs this far past the drawing, into the sheet's margin, in mm. */
const BAND_BLEED = 4;

/** Every other generation, counted out from the person. */
const banded = (generation: number) => Math.abs(generation) % 2 === 1;

/** Bands of rows or columns: each generation's stretch, halfway to the next. */
const straightBands = (drawing: Drawing, across: boolean): Band[] => {
  const spans = new Map<number, { low: number; high: number }>();
  for (const box of drawing.boxes) {
    const low = across ? box.x : box.y;
    const high = across ? box.x + BOX_WIDTH : box.y + box.height;
    const span = spans.get(box.generation);
    spans.set(box.generation, {
      high: Math.max(span?.high ?? high, high),
      low: Math.min(span?.low ?? low, low),
    });
  }
  // A band reaches a little past its boxes, not all the way to the next row.
  const pad = across ? COLUMN_GAP / 3 : GAP_Y / 3;
  return [...spans]
    .filter(([generation]) => banded(generation))
    .map(([, { low, high }]): Band =>
      across
        ? {
            bottom: drawing.height + BAND_BLEED,
            kind: "column",
            left: low - pad,
            right: high + pad,
            top: -BAND_BLEED,
          }
        : {
            bottom: high + pad,
            kind: "row",
            left: -BAND_BLEED,
            right: drawing.width + BAND_BLEED,
            top: low - pad,
          }
    );
};

/** The radius of each generation round the person, from where its boxes stand. */
const radiiAround = (drawing: Drawing, x: number, y: number) => {
  const radii = new Map<number, number>([[0, 0]]);
  for (const box of drawing.boxes) {
    if (box.generation === 0) {
      continue;
    }
    const radius = Math.hypot(
      box.x + BOX_WIDTH / 2 - x,
      box.y + box.height / 2 - y
    );
    radii.set(box.generation, Math.max(radii.get(box.generation) ?? 0, radius));
  }
  return radii;
};

/** A name is kept this far from any box, in mm. */
const LABEL_ROOM = 1;

/** Whether a rectangle round a middle comes near any box. */
const nearAnyBox = (
  boxes: readonly PosterBox[],
  x: number,
  y: number,
  width: number,
  height: number
) =>
  boxes.some(
    (box) =>
      x + width / 2 + LABEL_ROOM > box.x &&
      x - width / 2 - LABEL_ROOM < box.x + BOX_WIDTH &&
      y + height / 2 + LABEL_ROOM > box.y &&
      y - height / 2 - LABEL_ROOM < box.y + box.height
  );

/**
 * Rings and names of a tree on arcs, round the person's middle: each
 * generation is named on the horizon where its arc meets it, ancestors just
 * above, descendants just below, on the left or else on the right, wherever
 * no box stands.
 */
const arcsOf = (
  drawing: Drawing,
  words: PosterWords
): { rows: RowLabel[]; bands: Band[] } => {
  const root = drawing.boxes.find((box) => box.role === "root");
  if (!root) {
    return { bands: [], rows: [] };
  }
  const x = root.x + BOX_WIDTH / 2;
  const y = root.y + root.height / 2;
  const radii = radiiAround(drawing, x, y);
  const bands: Band[] = [];
  const rows: RowLabel[] = [];
  for (const [generation, radius] of radii) {
    if (generation === 0) {
      continue;
    }
    const up = generation > 0;
    const step = up ? 1 : -1;
    const label = words.generation(generation);
    const width = rowWidth(label, words);
    const middle = up ? y - ROW_FONT * 0.8 : y + ROW_FONT * 0.8;
    const side = [x - radius, x + radius].find(
      (at) => !nearAnyBox(drawing.boxes, at, middle, width, ROW_FONT)
    );
    if (side !== undefined) {
      rows.push({ label, x: side, y: middle });
    }
    if (banded(generation)) {
      const inner = radii.get(generation - step) ?? 0;
      const outer = radii.get(generation + step);
      bands.push({
        inner: (inner + radius) / 2,
        kind: "ring",
        outer:
          outer === undefined
            ? radius + BASE_HEIGHT / 2 + LABEL_ROOM * 2
            : (radius + outer) / 2,
        up,
        x,
        y,
      });
    }
  }
  return { bands, rows };
};

/**
 * The generations named for the form: in the margin beside the rows, above
 * the columns of a tree lying on its side, on the horizon of arcs; and every
 * other generation's band.
 */
const laidOut = (
  drawing: Drawing,
  form: TreeForm,
  words: PosterWords
): { drawing: Drawing; rows: RowLabel[]; bands: Band[] } => {
  if (form === "arc") {
    return { drawing, ...arcsOf(drawing, words) };
  }
  if (form !== "sideways") {
    const rowed = withRows(drawing, words);
    return { ...rowed, bands: straightBands(rowed.drawing, false) };
  }
  const turned = onItsSide(drawing);
  const columns = new Map<number, number>();
  for (const box of turned.boxes) {
    if (box.generation !== 0) {
      columns.set(box.generation, box.x + BOX_WIDTH / 2);
    }
  }
  if (columns.size < 2) {
    return { bands: straightBands(turned, true), drawing: turned, rows: [] };
  }
  const head = ROW_FONT + COLUMN_HEAD;
  const lowered = shifted(turned, 0, head);
  return {
    bands: straightBands(lowered, true),
    drawing: { ...lowered, height: turned.height + head },
    rows: [...columns].map(([generation, x]) => ({
      label: words.generation(generation),
      x,
      y: ROW_FONT,
    })),
  };
};

/** The grandparents' four sides and the children's branches, as on the fan. */
const treeGroups = (
  up: TreeNode | null,
  down: TreeNode | null,
  boxes: readonly PosterBox[],
  words: PosterWords
): LegendEntry[] => {
  const persons = (group: number) =>
    new Set(
      boxes.flatMap((box) =>
        box.hue === group ? [box.personId, ...box.partners] : []
      )
    ).size;
  const grandparents = (up?.children ?? []).flatMap(
    (parent) => parent.children
  );
  return [
    ...grandparents.map((node) => ({
      group: node.hue,
      label: words.side(words.name(node.personId)),
      persons: persons(node.hue),
    })),
    ...(down?.children ?? []).map((node) => ({
      group: node.hue,
      label: words.branch(words.name(node.personId)),
      persons: persons(node.hue),
    })),
  ].toSorted((a, b) => a.group - b.group);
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

/** Entries that must begin alike before their words are said once. */
const LEAD_LEAST = 2;

/**
 * A legend whose entries all begin with the same words ("Vorfahren von
 * Karl", "Vorfahren von Anna") says them once: the words, then the names.
 * Nothing where the entries differ or the language puts the name first.
 */
export const shortLegend = (
  entries: readonly LegendEntry[],
  words: Pick<PosterWords, "leads" | "unknown" | "width">
): LegendEntry[] | undefined => {
  const named = entries.filter((entry) => entry.label !== words.unknown);
  const lead = words.leads.find((candidate) =>
    named.every((entry) => entry.label.startsWith(`${candidate} `))
  );
  if (!lead || named.length < LEAD_LEAST) {
    return undefined;
  }
  const short = (entry: LegendEntry): LegendEntry => {
    if (entry.label === words.unknown) {
      return entry;
    }
    const label = entry.label.slice(lead.length + 1);
    return { ...entry, label, width: words.width(label) };
  };
  return [
    {
      group: OTHER,
      label: lead,
      lead: true,
      persons: 0,
      width: words.width(lead),
    },
    ...entries.map(short),
  ];
};

/** A timeline's legend: in its empty corner where it fits, else at its foot. */
export const timelineLegend = (
  timeline: TimelineLayout,
  groups: readonly LegendEntry[]
): { legend: LegendItem[]; height: number; foot: number } => {
  const entries = legendEntries(groups);
  if (entries.length < 2) {
    return { foot: 0, height: timeline.height, legend: [] };
  }
  const corner = cornerLegend(timeline, entries);
  if (corner) {
    return { foot: 0, height: timeline.height, legend: corner };
  }
  const { items, height } = placeLegend(
    entries,
    timeline.width,
    timeline.height
  );
  return { foot: height, height: timeline.height + height, legend: items };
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
  return {
    ...layout,
    foot: height,
    groups,
    height: layout.height + height,
    legend: items,
  };
};

const EMPTY: Drawing = {
  boxes: [],
  couples: [],
  height: 0,
  lines: [],
  width: 0,
};

/** The ancestors above, the descendants below, or both around the person. */
const drawAround = (
  up: TreeNode | null,
  down: TreeNode | null,
  staggered: boolean
): Drawing => {
  if (up && down) {
    return hourglass(up, down, staggered);
  }
  if (up) {
    return drawOne(up, true, false, staggered);
  }
  return down ? drawOne(down, false, false, staggered) : EMPTY;
};

/**
 * A tree around one person: ancestors above, descendants below or both,
 * the person in the middle with their brothers and sisters, the
 * generations named in the margin and coloured by side and branch.
 */
const treePoster = (snapshot: TreeSnapshot, options: PosterOptions): Built => {
  const { part, rootId, generations, words } = options;
  const portraitOf = portraitsIn(snapshot, options.portraits === true);
  if (part === "everyone") {
    return everyonePoster(snapshot, words, portraitOf);
  }
  const up =
    part === "descendants"
      ? null
      : roomForNames(
          ancestorTree(snapshot, rootId, generations, new Set()),
          words,
          portraitOf
        );
  const down =
    part === "ancestors"
      ? null
      : roomForNames(
          descendantTree(
            snapshot,
            rootId,
            generations,
            new Set(),
            OTHER,
            up ? SIDES : 0
          ),
          words,
          portraitOf
        );
  const form = options.treeForm;
  const straight = drawAround(up, down, false);
  // Staggered only where the half rows let the tree be printed larger.
  const staggered = form === "staggered" ? drawAround(up, down, true) : null;
  const one =
    staggered && onSheet(staggered) > onSheet(straight) ? staggered : straight;
  const marked = {
    ...one,
    boxes: one.boxes.map((box) =>
      box.generation === 0 ? { ...box, role: "root" as const } : box
    ),
  };
  // On arcs the person stays in the middle with their siblings in a row.
  const shaped = form === "arc" ? onArcs(marked) : marked;
  const withKin =
    up && up.children.length > 0
      ? withSiblings(
          shaped,
          snapshot,
          rootId,
          options.siblings,
          options.otherParents && form !== "arc"
        )
      : shaped;
  const roomy =
    form === "classic" || form === "staggered" ? aired(withKin) : withKin;
  const { drawing, rows, bands } = laidOut(roomy, form, words);
  return {
    ...treeLayout(drawing),
    bands,
    groups: treeGroups(up, down, drawing.boxes, words),
    rows,
  };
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
    options.across,
    options.emptyFields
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

/**
 * "∞ 1902" between two parents who married that year; nothing where the
 * year is not known, they did not marry, or one of them may be living and
 * the years of the living stay off the poster.
 */
const marriageText = (
  snapshot: TreeSnapshot,
  { first, second }: Couple,
  livingYears: boolean
): string | null => {
  if (
    !livingYears &&
    (isTreatedAsLiving(snapshot, first) || isTreatedAsLiving(snapshot, second))
  ) {
    return null;
  }
  const theirs = new Set(snapshot.familiesByPartner.get(second));
  for (const familyId of snapshot.familiesByPartner.get(first) ?? []) {
    const start = theirs.has(familyId)
      ? unionStartOf(snapshot, familyId)
      : undefined;
    const year = start?.type === "marriage" ? yearOfEvent(start) : null;
    if (year !== null) {
      return `∞ ${year}`;
    }
  }
  return null;
};

/** Everyone a laid-out poster draws, partners included. */
const drawnIn = (built: Built): Set<string> => {
  const drawn = new Set<string>();
  for (const box of built.boxes) {
    drawn.add(box.personId);
    for (const partner of box.partners) {
      drawn.add(partner);
    }
  }
  if (built.fan) {
    drawn.add(built.fan.centre.personId);
    if (built.fan.centre.partnerId) {
      drawn.add(built.fan.centre.partnerId);
    }
    for (const segment of built.fan.segments) {
      drawn.add(segment.personId);
    }
  }
  for (const fan of built.sun?.fans ?? []) {
    drawn.add(fan.founderId);
    for (const id of fan.partnerIds) {
      drawn.add(id);
    }
    for (const segment of fan.segments) {
      drawn.add(segment.personId);
    }
  }
  for (const bar of built.timeline?.bars ?? []) {
    drawn.add(bar.personId);
  }
  return drawn;
};

/** The tree a poster is drawn from: who the switches let on, held to the reach, cut. */
const posterTree = (
  snapshot: TreeSnapshot,
  options: PosterOptions,
  include: Include
) => {
  const included = includeTree(
    snapshot,
    options.rootId,
    include,
    options.part !== "everyone" && options.kind !== "stems"
  );
  const reached = reachTree(included.snapshot, options.rootId, options.reach);
  return {
    included,
    reached,
    ...cutTree(reached.snapshot, options.rootId, options.cut),
  };
};

/** A poster of everyone in its tree, whose drawing need not be asked who it shows. */
const showsWholeTree = (options: PosterOptions): boolean =>
  options.kind === "stems" ||
  (options.kind === "timeline" &&
    options.part !== "ancestors" &&
    options.part !== "descendants");

/**
 * How many each switch is about on this poster: who it would show with
 * every switch on, counted. Where a switch with anyone to show is off,
 * the poster is laid out once more with all of them on to know.
 */
const includedOn = (
  snapshot: TreeSnapshot,
  options: PosterOptions,
  members: IncludedTree["members"],
  current: { shown: TreeSnapshot; built: Built }
): IncludeCounts => {
  const allOn = INCLUDE_KEYS.every(
    (key) => options.include[key] || members[key].size === 0
  );
  const whole = showsWholeTree(options);
  if (allOn) {
    return countsAmong(
      members,
      whole ? new Set(current.shown.persons.keys()) : drawnIn(current.built)
    );
  }
  const { snapshot: every } = posterTree(snapshot, options, INCLUDE_ALL);
  if (whole) {
    return countsAmong(members, new Set(every.persons.keys()));
  }
  return countsAmong(members, drawnIn(BUILDERS[options.kind](every, options)));
};

export const layoutPoster = (
  snapshot: TreeSnapshot,
  options: PosterOptions,
  onProgress?: Progress
): PosterLayout => {
  const {
    included,
    reached,
    snapshot: shown,
    hidden,
  } = posterTree(snapshot, options, options.include);
  const years =
    hidden.size === 0 && options.livingYears
      ? options.words.years
      : (personId: string) => {
          const own =
            options.livingYears || !isTreatedAsLiving(snapshot, personId)
              ? options.words.years(personId)
              : "";
          const behind = hidden.get(personId);
          if (behind === undefined) {
            return own;
          }
          return own ? `${own} · +${behind}` : `+${behind}`;
        };
  const drawn = BUILDERS[options.kind](
    shown,
    { ...options, words: { ...options.words, years } },
    onProgress
  );
  const laid = drawn.couples
    ? {
        ...drawn,
        couples: drawn.couples.flatMap((couple) => {
          const text = marriageText(snapshot, couple, options.livingYears);
          return text ? [{ ...couple, text }] : [];
        }),
      }
    : drawn;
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
  const counts = includedOn(snapshot, options, included.members, {
    built: drawn,
    shown,
  });
  if (!options.legend) {
    return {
      ...built,
      groups,
      included: counts,
      left: reached.left,
      legend: [],
    };
  }
  // The legend names the places of origin: written large over the fans as
  // well, they only stood in the way of the names.
  const named =
    built.sun && options.arrangement !== "islands"
      ? { ...built, sun: { ...built.sun, labels: [] } }
      : built;
  const placed = withLegend({ ...named, groups });
  return {
    ...placed,
    footLegend: shortLegend(placed.legend, options.words),
    included: counts,
    left: reached.left,
  };
};
