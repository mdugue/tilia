import { birthYears, isBiological, parentsOf, unionStartOf } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import { yearOfEvent } from "../../lib/event-year";
import { portraitOf as personPortrait } from "../../lib/face-frame";
import type { FaceFrame } from "../../lib/face-frame";
import type { Arrangement } from "./arrange";
import { castOf, tellsDates } from "./cast";
import type { Casting } from "./cast";
import { entryWidth, legendEntries, OTHER, SIDES } from "./colours";
import type { HueOrder, LegendEntry } from "./colours";
import { netsOf } from "./everyone";
import { groupsOf } from "./everyone/groups";
import type { Groups } from "./everyone/groups";
import { kinOf } from "./everyone/kin";
import { hasSides, layoutFanPoster } from "./fan";
import type { FanForm, FanPoster, FanWords } from "./fan";
import { countsAmong, INCLUDE_ALL, INCLUDE_KEYS } from "./include";
import type { IncludeCounts, IncludedTree } from "./include";
import { joinLine, startBox, withPoints } from "./joins";
import type { Anchor, JoinLine, Point } from "./joins";
import type { PosterKind, PosterPart } from "./kinds";
import { narrowestSplit } from "./metrics";
import type { Measure } from "./metrics";
import {
  flowRows,
  FOOT_DOT,
  goodSize,
  NAME_SIZE,
  pointsOf,
  shortRoom,
} from "./paper";
import type { Panels } from "./paper";
import type { PosterPeriod } from "./periods";
import { byBirth } from "./rings";
import type { Descent } from "./rings";
import { layoutSun } from "./sun";
import type { SunColouring, SunLayout, SunWords } from "./sun";
import { everyoneColours, layoutTimeline, TIMELINE_FONT } from "./timeline";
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

/** Words a layout prints but cannot know itself. */
export interface PosterWords extends SunWords, FanWords, TimelineWords {
  /** When a generation was born: "um 1850". */
  around: (year: number) => string;
  /** Over families that nothing in the tree joins to the others. */
  apart: string;
  /** The name of a person as printed. */
  name: (personId: string) => string;
  /** The same for a partner in someone else's box, where there is less room. */
  shortName: (personId: string) => string;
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
 * a tree or timeline of everyone (sides and branches go by the person otherwise).
 */
export const choosesColouring = (kind: PosterKind, part: PosterPart) =>
  kind === "stems" || part === "everyone";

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
  return kind !== "stems" && hasSides(part) ? "sides" : "plain";
};

export interface PosterOptions extends Casting {
  kind: PosterKind;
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
  /** Fan: the person's circle on a ring around it. */
  umfeld: boolean;
  /** Fan: how it lies on the sheet (`FanForm`). */
  fanForm: FanForm;
  /** The sheet lies across: a turned fan is fitted to a wide room. */
  across: boolean;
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
  /** Drawn for a card: its low room gets no air between the generations. */
  card?: boolean;
  words: PosterWords;
}

/** The options as a kind is laid out from them. */
interface BuildOptions extends PosterOptions {
  /** The tree with whom the user left out still in it, for the colours. */
  before?: TreeSnapshot;
}

/** Told how far a long layout has come, from 0 to 1. */
type Progress = (share: number) => void;

/** Width of a box where nothing asks for a narrower one. */
export const BOX_WIDTH = 48;
/** Room inside a box, around its contents. */
export const BOX_PAD = 3;
/** Heights of the texts under a name in a box, in mm. */
export const YEARS_SIZE = 2.8;
export const PARTNER_SIZE = 2.7;
export const PARTNER_YEARS_SIZE = 2.4;
/** Height of the year two people married, over the line between them. */
export const COUPLE_SIZE = 2.6;
/** Room for a name in a box of `width` mm: names stand in the middle of it. */
export const nameRoom = (width: number): number => width - 2 * BOX_PAD;

/** A name takes at most this many lines in its box. */
const MOST_NAME_LINES = 3;
/** Lines of a name that a box without partners holds as it is. */
const FREE_NAME_LINES = 2;

/** A name as it stands in its box: its lines, their size and the widest. */
interface BoxedName {
  lines: string[];
  fontSize: number;
  width: number;
}

/**
 * A name in a box of `boxWidth` mm: on one line where it fits, else on two
 * or more, up to `most`, cut where the widest is narrowest, and smaller
 * where even they do not fit.
 */
export const boxName = (
  text: string,
  measure: Measure,
  boxWidth: number,
  most = MOST_NAME_LINES
): BoxedName => {
  const bold = (line: string) => measure(line, true);
  const room = nameRoom(boxWidth);
  let best = { lines: [text], width: bold(text) };
  for (
    let count = 2;
    count <= most && best.width * NAME_SIZE > room;
    count += 1
  ) {
    const split = narrowestSplit(text, bold, count);
    if (split && split.width < best.width) {
      best = split;
    }
  }
  const fontSize = Math.min(NAME_SIZE, room / Math.max(best.width, 1));
  return { fontSize, lines: best.lines, width: best.width * fontSize };
};

/** Before a partner's name in a box: "∞ ", or numbered where there are several. */
export const partnerMark = (index: number, count: number): string =>
  count > 1 ? `∞${index + 1} ` : "∞ ";
const BASE_HEIGHT = 17;
const PARTNER_HEIGHT = 8;
const GAP_X = 6;
const GAP_Y = 20;

/** What stands in a box, as printed. */
interface BoxText {
  name: string;
  /** The lifespan; empty where the poster keeps it to itself. */
  years: string;
  /** The partners in the same box, in the order of `partners`. */
  partners: readonly { name: string; years: string }[];
}

/** A person's box where a layout put it, before it is written in. */
interface PlacedBox {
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
  width: number;
  height: number;
  generation: number;
}

export interface PosterBox extends PlacedBox {
  text: BoxText;
}

/**
 * The name in its box. A brother's or sister's box beside the tree does not
 * grow with its name, so it stands on the lines there is room for.
 */
export const nameIn = (
  { role, text, width }: Pick<PosterBox, "role" | "text" | "width">,
  measure: Measure
): BoxedName =>
  boxName(
    text.name,
    measure,
    width,
    role === "sibling" ? FREE_NAME_LINES : MOST_NAME_LINES
  );

export interface PosterLayout {
  boxes: PosterBox[];
  /** What joins the boxes. */
  lines: JoinLine[];
  /** A tree of everyone: one net of families, no one further out than another. */
  net?: true;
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
   * under the drawing by `layoutPoster`. */
  legend: LegendItem[];
  /**
   * The legend as it stands at the foot of a sheet, where its entries all
   * begin alike: those words once, then each entry without them.
   */
  footLegend?: LegendEntry[];
  /** Every group with a colour, the largest first, for choosing colours. */
  groups: LegendEntry[];
  /**
   * Height the legend adds under the drawing, in mm at scale 1; absent
   * without one. A poster sets it at the foot of its sheet instead
   * (`sheetFrame`).
   */
  foot?: number;
  /** The sheet carries no title: its room goes to the drawing (`withTitle`). */
  untitled?: boolean;
  /** On a sheet to fold: its panels, and where the drawing stands on it, in mm. */
  fold?: { panels: Panels; left: number; top: number };
  /** One fan around a person (kind "fan"). */
  fan?: FanPoster;
  /** Every stem as a packed fan (kind "stems"). */
  sun?: SunLayout;
  /** Lives on a time axis (kind "timeline"). */
  timeline?: TimelineLayout;
  /** The circle of the fan's person on a ring around it. */
  umfeld?: UmfeldRing;
}

/**
 * A layout with or without its title. The title is the sheet's and not the
 * drawing's, so leaving it out lays nothing out anew.
 */
export const withTitle = (
  layout: PosterLayout,
  titled: boolean
): PosterLayout => (titled ? layout : { ...layout, untitled: true });

export const LEGEND_FONT = 3.2;
const LEGEND_ROW = 6;
const LEGEND_TOP = 8;
const LEGEND_GAP = 7;

/** An entry of the legend, placed: (x, y) is the middle of its dot. */
export interface LegendItem extends LegendEntry {
  x: number;
  y: number;
}

/**
 * A legend's entries set in `rows` (`flowRows`), each row centred in
 * `width`: the letters `font` high, the first row at `top`.
 */
export const placeRows = (
  entries: readonly LegendEntry[],
  rows: readonly (readonly number[])[],
  {
    font,
    gap,
    step,
    top,
    width,
  }: { font: number; gap: number; step: number; top: number; width: number }
): LegendItem[] => {
  const widthOf = (entry: LegendEntry) => (entryWidth(entry) + FOOT_DOT) * font;
  const items: LegendItem[] = [];
  for (const [index, row] of rows.entries()) {
    const placed = row.flatMap((at) => entries[at] ?? []);
    let total = gap * (placed.length - 1);
    for (const entry of placed) {
      total += widthOf(entry);
    }
    let x = Math.max(0, (width - total) / 2) + font * 0.42;
    for (const entry of placed) {
      items.push({ ...entry, x, y: top + index * step });
      x += widthOf(entry) + gap;
    }
  }
  return items;
};

/** The entries in rows as wide as the drawing, from `top` down. */
const placeLegend = (
  entries: readonly LegendEntry[],
  width: number,
  top: number
): { items: LegendItem[]; height: number } => {
  const rows = flowRows(
    entries.map((entry) => (entryWidth(entry) + FOOT_DOT) * LEGEND_FONT),
    LEGEND_GAP,
    width
  );
  return {
    height: LEGEND_TOP + rows.length * LEGEND_ROW,
    items: placeRows(entries, rows, {
      font: LEGEND_FONT,
      gap: LEGEND_GAP,
      step: LEGEND_ROW,
      top: top + LEGEND_TOP,
      width,
    }),
  };
};

interface TreeNode {
  personId: string;
  hue: number;
  pair?: readonly [number, number];
  partners: string[];
  children: TreeNode[];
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
 * Every further line of a name pushes the partners under it down, so a box
 * with partners grows by it; one without has room for a second line.
 */
const roomForNames = (
  node: TreeNode,
  words: PosterWords,
  portraitOf: (personId: string) => Pictured | null,
  boxWidth: number
): TreeNode => {
  const children = node.children.map((child) =>
    roomForNames(child, words, portraitOf, boxWidth)
  );
  const pictured = portraitOf(node.personId) ?? {};
  const { lines, fontSize } = boxName(
    words.name(node.personId),
    words.width,
    boxWidth
  );
  const held = node.partners.length === 0 ? FREE_NAME_LINES : 1;
  return {
    ...node,
    ...pictured,
    children,
    extra: Math.max(0, lines.length - held) * fontSize * NAME_LEADING,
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

/** Who is drawn in a tree so far: in a box of their own, or in a partner's. */
interface Seen {
  own: Set<string>;
  beside: Set<string>;
}

/**
 * Whether a child gets a box at `depth`. A person met twice (cousins who
 * married) is drawn once, but for one who stands in the cousin's box and
 * has children with someone else: those hang from a box of their own.
 */
const getsBox = (
  snapshot: TreeSnapshot,
  personId: string,
  depth: number,
  { own, beside }: Seen
): boolean =>
  !own.has(personId) &&
  (!beside.has(personId) ||
    (depth > 1 &&
      partnersAndChildren(snapshot, personId).children.some(
        ({ id }) => !(own.has(id) || beside.has(id))
      )));

/**
 * A person's descendants. Below the person each child begins a branch of
 * its own colour, `branchOf`; deeper down a branch keeps it.
 */
const descendantTree = (
  snapshot: TreeSnapshot,
  personId: string,
  depth: number,
  seen: Seen,
  hue = OTHER,
  branchOf: ((childId: string) => number) | null = null
): TreeNode => {
  seen.own.add(personId);
  const { partners, children } = partnersAndChildren(snapshot, personId);
  for (const partner of partners) {
    seen.beside.add(partner);
  }
  const node: TreeNode = {
    children: [],
    from: null,
    hue,
    partners,
    personId,
  };
  if (depth <= 1) {
    return node;
  }
  for (const { id, from } of children) {
    if (getsBox(snapshot, id, depth - 1, seen)) {
      const branch = branchOf ? branchOf(id) : hue;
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

/** How many generations up each ancestor stands, by the shortest way. */
const generationsUp = (
  snapshot: TreeSnapshot,
  personId: string
): Map<string, number> => {
  const up = new Map([[personId, 0]]);
  // A map also hands out what is added while it is walked, here in the
  // order of the generations.
  for (const [id, generation] of up) {
    for (const { parentId } of twoParents(snapshot, id)) {
      if (!up.has(parentId)) {
        up.set(parentId, generation + 1);
      }
    }
  }
  return up;
};

/**
 * A person's ancestors, by Kekulé number: each grandparent's line takes
 * the colour of its side (as on the fan), a parent the blend of the two
 * sides above. An ancestor met twice is drawn once, where they are nearest
 * (`nearest`), so that as many generations as possible stand above them.
 */
const ancestorTree = (
  snapshot: TreeSnapshot,
  personId: string,
  depth: number,
  nearest: ReadonlyMap<string, number>,
  seen = new Set<string>(),
  sosa = 1,
  generation = 0
): TreeNode => {
  seen.add(personId);
  const index = sosa - 2 ** generation;
  const node: TreeNode = {
    children: [],
    from: null,
    hue: generation >= 2 ? Math.floor(index / 2 ** (generation - 2)) : OTHER,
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
    if (
      !seen.has(parent.parentId) &&
      nearest.get(parent.parentId) === generation + 1
    ) {
      node.children.push(
        ancestorTree(
          snapshot,
          parent.parentId,
          depth - 1,
          nearest,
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

/** The first line of a box's name, from the box's top. */
const NAME_LINE = 5;

/** Where a box's names stand: the person's first, then each partner's. */
export const namesIn = (
  box: PlacedBox
): (readonly [string, number, number])[] => [
  [
    box.personId,
    centreX(box),
    box.y + NAME_LINE + (box.portrait ? PORTRAIT_ROOM : 0),
  ],
  ...box.partners.map(
    (partner, index) =>
      [
        partner,
        centreX(box),
        // Counted up from the foot, since a name on two lines makes the box taller.
        box.y + box.height - (box.partners.length - index) * PARTNER_HEIGHT,
      ] as const
  ),
];

const heightOf = (node: TreeNode): number =>
  BASE_HEIGHT +
  (node.portrait ? PORTRAIT_ROOM : 0) +
  (node.extra ?? 0) +
  PARTNER_HEIGHT * node.partners.length;

interface Placed {
  node: TreeNode;
  column: number;
  depth: number;
  children: Placed[];
}

const place = (
  node: TreeNode,
  depth: number,
  next: { column: number }
): Placed => {
  const children = node.children.map((child) => place(child, depth + 1, next));
  const columns = children.map((child) => child.column);
  if (columns.length === 0) {
    const { column } = next;
    next.column += 1;
    return { children, column, depth, node };
  }
  const column = (Math.min(...columns) + Math.max(...columns)) / 2;
  return { children, column, depth, node };
};

const walk = (placed: Placed, visit: (item: Placed) => void): void => {
  visit(placed);
  for (const child of placed.children) {
    walk(child, visit);
  }
};

const moved = (line: readonly Point[], dx: number, dy: number): Point[] =>
  line.map(([x, y]) => [x + dx, y + dy]);

/**
 * Two parents side by side, and where the line between them runs; `text`
 * is what is written there (the year they married), once it is known.
 */
export interface Couple {
  first: string;
  second: string;
  /** What the place hangs on. */
  at: Anchor;
  x: number;
  y: number;
  text?: string;
}

/** One tree, drawn from (0, 0). */
interface Drawing {
  boxes: PlacedBox[];
  couples: Couple[];
  lines: JoinLine[];
  width: number;
  height: number;
}

/** The middle of a box across. */
const centreX = (box: PlacedBox): number => box.x + box.width / 2;

const STEP = BOX_WIDTH + GAP_X;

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
    const { node, depth } = item;
    boxHeights[depth] = Math.max(boxHeights[depth] ?? 0, heightOf(node));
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
  const boxes: PlacedBox[] = [];
  const lines: JoinLine[] = [];
  const couples: Couple[] = [];
  const boxOf = (item: Placed): PlacedBox => {
    const boxHeight = heightOf(item.node);
    const slot = boxHeights[item.depth] ?? 0;
    const rowTop =
      (top[item.depth] ?? 0) + (halfRowOf.get(item) ?? 0) * (slot + SUB_GAP);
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
      partners: item.node.partners,
      personId: item.node.personId,
      ...picturedOf(item.node),
      width: BOX_WIDTH,
      x: item.column * columnStep,
      y,
    };
  };
  walk(root, (item) => {
    const box = boxOf(item);
    boxes.push(box);
    if (item.children.length === 0) {
      return;
    }
    const kids = item.children.map(boxOf);
    const centre = centreX(box);
    // One line to each box of the next row, up or down, bent round twice.
    const start = upward ? box.y : box.y + box.height;
    const mid =
      (upward
        ? (top[item.depth] ?? start)
        : (top[item.depth + 1] ?? start + GAP_Y)) -
      GAP_Y / 2;
    for (const kid of kids) {
      const x = centreX(kid);
      lines.push(
        joinLine({
          from: { boxes: [box.key] },
          id: kid.key,
          points: [
            [centre, start],
            [centre, mid],
            [x, mid],
            [x, upward ? kid.y + kid.height : kid.y],
          ],
          to: kid.key,
        })
      );
    }
    const [father, mother] = kids;
    if (upward && father && mother) {
      couples.push({
        at: { line: father.key },
        first: father.personId,
        second: mother.personId,
        x: centre,
        y: mid,
      });
    }
  });
  return { boxes, couples, lines, ...extentOf(boxes) };
};

type Drawn = Omit<Built, "shown" | "nameSizes" | "groups">;

const treeLayout = (drawn: Drawn): Built => ({
  ...drawn,
  groups: [],
  nameSizes: [NAME_SIZE],
  shown: drawnIn({ boxes: drawn.boxes }).size,
});

const drawOne = (tree: TreeNode, upward: boolean, staggered = false) =>
  drawTree(place(tree, 0, { column: 0 }), upward, staggered);

/**
 * Ancestors above and descendants below one person, like an hourglass:
 * the person's box (with partners) joins both halves.
 */
const hourglass = (
  upTree: TreeNode,
  downTree: TreeNode,
  staggered: boolean
): Drawing => {
  const up = drawOne(upTree, true, staggered);
  const down = drawOne(downTree, false, staggered);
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
    lines: [
      // Of the person's two boxes the lower one stays, for both halves.
      ...top.lines.map((line) =>
        startBox(line) === upRoot.key
          ? { ...line, from: { boxes: [downRoot.key] as const } }
          : line
      ),
      ...bottom.lines,
    ],
    ...extentOf(boxes),
  };
};

/** How far a set of boxes reaches to the right and down. */
const extentOf = (
  boxes: readonly PlacedBox[]
): { height: number; width: number } => {
  let height = 0;
  let width = 0;
  for (const box of boxes) {
    height = Math.max(height, box.y + box.height);
    width = Math.max(width, box.x + box.width);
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
  height: drawing.height + dy,
  lines: withPoints(drawing.lines, ({ points }) => moved(points, dx, dy)),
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
export const SIBLING_JOIN = 3;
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
): PlacedBox => ({
  from: null,
  generation: at.generation,
  height: BASE_HEIGHT,
  hue: OTHER,
  key: `${personId}:${at.kind}`,
  partners: [],
  personId,
  role: "sibling",
  width: BOX_WIDTH,
  x: at.x,
  y: at.y,
});

/** A brother or sister of the person, drawn in the person's row. */
const siblingBox = (
  root: PlacedBox,
  personId: string,
  offset: number
): PlacedBox =>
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
    root: PlacedBox;
    before: string[];
    after: string[];
    drawn: Set<string>;
    taken: { left: number; right: number };
  }
): { halves: PlacedBox[]; halfLines: JoinLine[] } => {
  const { root, before, after, drawn, taken } = around;
  const centre = centreX(root);
  const mid = root.y - GAP_Y / 2;
  const halves: PlacedBox[] = [];
  const halfLines: JoinLine[] = [];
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
    const parentCentre = box ? centreX(box) : centre;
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
      // A parent who is not on the poster has no box to begin at.
      let anchor: Anchor = { boxes: [(box ?? root).key] };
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
        halfLines.push(
          joinLine({
            dashed: true,
            from: anchor,
            id: partner.key,
            points: [
              [from, top],
              [from, join],
              [partnerCentre, join],
              [partnerCentre, box.y + BASE_HEIGHT],
            ],
            to: partner.key,
          })
        );
        anchor = { line: partner.key };
        from = (from + partnerCentre) / 2;
        start = join;
      }
      for (const id of towards < 0 ? children.toReversed() : children) {
        taken[side] += 1;
        const sibling = siblingBox(root, id, towards * taken[side]);
        halves.push(sibling);
        drawn.add(id);
        const x = centreX(sibling);
        halfLines.push(
          joinLine({
            dashed: true,
            from: anchor,
            id: sibling.key,
            points: [
              [from, start],
              [from, low],
              [x, low],
              [x, sibling.y],
            ],
            to: sibling.key,
          })
        );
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
  const centre = centreX(root);
  const mid = root.y - GAP_Y / 2;
  // The lines up to the parents; those down to the children begin there too.
  const own = drawing.lines.filter(
    (line) =>
      startBox(line) === root.key && (line.points.at(-1)?.[1] ?? 0) < root.y
  );
  // From where the person's own line has bent toward that side, or straight
  // from it where it does not.
  const lines = siblings.map((box) => {
    const x = centreX(box);
    const side = Math.sign(x - centre);
    const bent = own.find(
      ({ points }) =>
        Math.sign((points.at(-1)?.[0] ?? centre) - centre) === side
    );
    const line = bent ?? own[0];
    return joinLine({
      from: line ? { line: line.id } : { boxes: [root.key] },
      id: box.key,
      points: [
        [bent ? centre + side * SIBLING_JOIN : centre, mid],
        [x, mid],
        [x, box.y],
      ],
      to: box.key,
    });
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
      lines: [...drawing.lines, ...lines, ...halfLines],
      width: Math.max(drawing.width, ...boxes.map((box) => box.x + box.width)),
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
export const rowWidth = (label: string, measure: Measure): number =>
  measure(label.toLocaleUpperCase()) * ROW_FONT * SMALL_CAP_WIDTH +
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

/** What stands beside a row: a generation's name ("Großeltern"), or when it was born ("um 1850"). */
export interface RowLabel {
  label: string;
  /** The boxes it names, by their keys; none for a heading over all that follows. */
  boxes: readonly string[];
  /** The middle of the row's boxes. */
  y: number;
  /** Set for a heading, centred here: over the columns of a tree on its side, or over families nothing joins. */
  x?: number;
}

/**
 * A tree with `labels` in the margin left of it, and as much room on the
 * right, so the tree stays under the middle of the title. One label alone
 * says nothing and is left out.
 */
const inMargin = (
  drawing: Drawing,
  labels: RowLabel[],
  words: PosterWords
): { drawing: Drawing; rows: RowLabel[] } => {
  if (labels.length < 2) {
    return { drawing, rows: [] };
  }
  const gutter =
    Math.max(...labels.map(({ label }) => rowWidth(label, words.width))) +
    ROW_GAP;
  return {
    drawing: {
      ...shifted(drawing, gutter),
      width: drawing.width + 2 * gutter,
    },
    rows: labels,
  };
};

const keysIn = (
  boxes: readonly PlacedBox[],
  generation: number
): readonly string[] =>
  boxes.filter((box) => box.generation === generation).map(({ key }) => key);

/** The generations named in the margin. */
const withRows = (
  drawing: Drawing,
  words: PosterWords
): { drawing: Drawing; rows: RowLabel[] } => {
  const rows = rowsOf(drawing.boxes);
  rows.delete(0);
  const labels = [...rows].map(([generation, { top, bottom }]) => ({
    boxes: keysIn(drawing.boxes, generation),
    label: words.generation(generation),
    // Ancestors stand on a line, descendants hang from one.
    y: generation > 0 ? bottom - BASE_HEIGHT / 2 : top + BASE_HEIGHT / 2,
  }));
  return inMargin(drawing, labels, words);
};

/** How a tree's boxes are drawn: filled with their colour, ringed in it, or the names alone. */
export const BOX_STYLES = ["filled", "outlined", "text"] as const;
export type BoxStyle = (typeof BOX_STYLES)[number];

/** How a tree's generations lie on the sheet. */
export const TREE_FORMS = ["classic", "staggered", "sideways", "arc"] as const;
export type TreeForm = (typeof TREE_FORMS)[number];

/** Each generation's band from top to bottom, by generation. */
const rowsOf = (boxes: readonly PlacedBox[]) => {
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
  return {
    ...drawing,
    boxes: drawing.boxes.map((box) => ({ ...box, y: down(box.y) })),
    couples: drawing.couples.map((couple) => ({
      ...couple,
      y: down(couple.y),
    })),
    height: down(drawing.height),
    lines: withPoints(drawing.lines, ({ points }) =>
      points.map(([x, y]) => [x, down(y)])
    ),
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
  // Top of a row is its column's left edge, its bottom the right edge.
  const knots = [...rowsOf(drawing.boxes)]
    .toSorted(([a], [b]) => b - a)
    .flatMap(([generation, { bottom, top }]): [number, number][] => {
      const left = columnOf(generation);
      return [
        [top, left],
        [bottom, left + BOX_WIDTH],
      ];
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
    y: centreX(box) * down - box.height / 2,
  }));
  return framed({
    boxes,
    couples: drawing.couples.map((couple) => {
      const [x, y] = turn([couple.x, couple.y]);
      return { ...couple, x, y };
    }),
    height: 0,
    lines: withPoints(drawing.lines, ({ points }) => points.map(turn)),
    width: 0,
  });
};

/** Moves a drawing so that it starts at (0, 0) and measures it anew. */
const framed = (drawing: Drawing): Drawing => {
  // Loops, not Math.min(...spread): a big tree has more points than an
  // engine takes as arguments.
  const points = drawing.lines.flatMap((line) => line.points);
  let left = Number.POSITIVE_INFINITY;
  let top = Number.POSITIVE_INFINITY;
  let right = Number.NEGATIVE_INFINITY;
  let bottom = Number.NEGATIVE_INFINITY;
  for (const box of drawing.boxes) {
    left = Math.min(left, box.x);
    top = Math.min(top, box.y);
    right = Math.max(right, box.x + box.width);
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

const tallestIn = (row: readonly PlacedBox[]): number =>
  Math.max(...row.map((box) => box.height));

/**
 * The turn between two neighbours on a ring of `radius` that keeps their
 * upright boxes apart: side by side at its top, and corner to corner where
 * they stand aslant of each other.
 */
const turnBetween = (radius: number, tallest: number): number => {
  const aslant = Math.hypot(BOX_WIDTH, tallest) + 1;
  return Math.max(
    (BOX_WIDTH + SLOT_GAP) / radius,
    2 * Math.asin(Math.min(1, aslant / (2 * radius)))
  );
};

/**
 * Sets the generations on half circles round the person: ancestors above,
 * descendants below, each generation further out, the boxes upright. A row
 * becomes an arc, which is longer than the row under it, so the outer
 * generations find room without the sheet growing as wide. With
 * `siblings` the ends of the arcs keep clear of the person's row.
 */
const onArcs = (drawing: Drawing, siblings: boolean): Drawing => {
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
  // How far to either side a ring's boxes may turn: brothers and sisters
  // stand level with the person's top, and nobody may lie over them.
  const edgeOf = (sign: number, radius: number, tallest: number): number => {
    const half = root.height / 2;
    const row = sign > 0 ? half : BASE_HEIGHT - half;
    const clear = siblings ? tallest / 2 + row + SLOT_GAP : 0;
    return Math.min(
      sweep / 2,
      Math.PI / 2 - Math.asin(Math.min(1, clear / radius))
    );
  };
  // Each generation's radius: a steady step further out, so the rings stay
  // evenly apart however uneven the tree, and long enough for its boxes.
  const radiiOf = (sign: number) => {
    const found: [number, number][] = [];
    let radius = root.height / 2;
    for (let generation = sign; rows.has(generation); generation += sign) {
      const row = drawing.boxes.filter((box) => box.generation === generation);
      const tallest = tallestIn(row);
      radius = Math.max(
        radius + STEP,
        radius + tallest + GAP_Y,
        ((row.length - 1) * (BOX_WIDTH + SLOT_GAP)) / sweep
      );
      while (
        (row.length - 1) * turnBetween(radius, tallest) >
        2 * edgeOf(sign, radius, tallest)
      ) {
        radius += 1;
      }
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
    const radius = radii.get(generation) ?? 1;
    const tallest = tallestIn(row);
    const given = spreadOut(
      wanted,
      turnBetween(radius, tallest),
      edgeOf(generation, radius, tallest)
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
  const knots = rowsByTop.flatMap(([generation, row]): [number, number][] => {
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
    return { ...box, x: x - box.width / 2, y: y - box.height / 2 };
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
    height: 0,
    lines: withPoints(drawing.lines, ({ dashed, points }) =>
      dashed ? bent(points) : curved(points)
    ),
    width: 0,
  });
};

/** How large a drawing comes out on a sheet of A proportions, either way up. */
const onSheet = ({ width, height }: Pick<Drawing, "width" | "height">) => {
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
    const high = across ? box.x + box.width : box.y + box.height;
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
    const radius = Math.hypot(centreX(box) - x, box.y + box.height / 2 - y);
    radii.set(box.generation, Math.max(radii.get(box.generation) ?? 0, radius));
  }
  return radii;
};

/** A name is kept this far from any box, in mm. */
const LABEL_ROOM = 1;

/** Whether a rectangle round a middle comes near any box. */
const nearAnyBox = (
  boxes: readonly PlacedBox[],
  x: number,
  y: number,
  width: number,
  height: number
) =>
  boxes.some(
    (box) =>
      x + width / 2 + LABEL_ROOM > box.x &&
      x - width / 2 - LABEL_ROOM < box.x + box.width &&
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
  const x = centreX(root);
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
    const width = rowWidth(label, words.width);
    const middle = up ? y - ROW_FONT * 0.8 : y + ROW_FONT * 0.8;
    const side = [x - radius, x + radius].find(
      (at) => !nearAnyBox(drawing.boxes, at, middle, width, ROW_FONT)
    );
    if (side !== undefined) {
      rows.push({
        boxes: keysIn(drawing.boxes, generation),
        label,
        x: side,
        y: middle,
      });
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
      columns.set(box.generation, centreX(box));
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
      boxes: keysIn(turned.boxes, generation),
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
  boxes: readonly PlacedBox[],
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
type Lettered = Omit<PosterLayout, "legend">;

/** A layout as a kind is built, before its boxes are written in. */
type Built = Omit<Lettered, "boxes"> & { boxes: PlacedBox[] };

/** Entries that must begin alike before their words are said once. */
const LEAD_LEAST = 2;

/**
 * A legend whose entries all begin with the same words ("Vorfahren von
 * Karl", "Vorfahren von Anna") says them once: the words, then the names.
 * Nothing where the entries differ or the language puts the name first.
 */
const shortLegend = (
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

const withLegend = ({ groups, ...layout }: Lettered): PosterLayout => {
  const entries = legendEntries(groups);
  if (entries.length === 0) {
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
    return drawOne(up, true, staggered);
  }
  return down ? drawOne(down, false, staggered) : EMPTY;
};

/** At most this many brothers and sisters without a family stand one under the other: whichever lets everyone be printed largest. */
const PILES = [1, 2, 3, 4, 6] as const;
/** With this many boxes the highest pile is always the one, so the others are not tried. */
const MANY_BOXES = 1000;
const HIGH_PILES = [6] as const;
/**
 * Boxes of everyone may be narrower than the others: most names fill half of
 * one, and a wide tree is printed the larger the less room its boxes take.
 */
const NARROWEST = 34;
const NARROW_WIDTHS = [40, NARROWEST] as const;
/** Names that come out this large on A0, in points, need no narrower boxes. */
const LARGE_ENOUGH = 8;
/** What narrower boxes must gain in the size of the names to be taken. */
const NARROW_GAIN = 1.08;
/** The short side of A0 between its margins, in mm. */
const A0_ROOM = shortRoom("A0");
/** Between families that nothing joins. */
const NET_GAP = 34;

interface NetLine {
  nets: Drawing[];
  width: number;
  height: number;
}

/** `nets` in lines at most `across` wide. */
const linesOf = (nets: readonly Drawing[], across: number): NetLine[] => {
  const lines: NetLine[] = [];
  for (const net of nets) {
    const last = lines.at(-1);
    if (last && last.width + NET_GAP / 2 + net.width <= across) {
      last.nets.push(net);
      last.width += NET_GAP / 2 + net.width;
      last.height = Math.max(last.height, net.height);
    } else {
      lines.push({ height: net.height, nets: [net], width: net.width });
    }
  }
  return lines;
};

/**
 * Families that nothing joins to each other, the largest on top and the
 * others in lines under it, each under its middle: as wide as the widest
 * family, or wider where many small ones then fill a sheet better.
 */
const stacked = (nets: readonly Drawing[]): Drawing => {
  const [first, ...rest] = nets;
  if (!first) {
    return EMPTY;
  }
  const { width } = first;
  const widest = Math.max(width, ...rest.map((net) => net.width));
  let area = 0;
  for (const net of nets) {
    area += (net.width + NET_GAP / 2) * (net.height + NET_GAP / 2);
  }
  let across = widest;
  let lines = linesOf(rest, widest);
  let size = 0;
  for (const shape of [0, Math.SQRT1_2, Math.SQRT2]) {
    const target = Math.max(widest, Math.sqrt(area * shape));
    const tried = linesOf(rest, target);
    let height = first.height + NET_GAP;
    for (const line of tried) {
      height += line.height + NET_GAP / 2;
    }
    const now = onSheet({ height, width: target });
    if (now > size) {
      across = target;
      lines = tried;
      size = now;
    }
  }
  const placed: Drawing[] = [shifted(first, (across - width) / 2)];
  let y = first.height + NET_GAP;
  for (const line of lines) {
    let x = (across - line.width) / 2;
    for (const net of line.nets) {
      placed.push(shifted(net, x, y));
      x += net.width + NET_GAP / 2;
    }
    y += line.height + NET_GAP / 2;
  }
  const boxes = placed.flatMap((net) => net.boxes);
  return {
    boxes,
    couples: placed.flatMap((net) => net.couples),
    lines: placed.flatMap((net) => net.lines),
    height: extentOf(boxes).height,
    width: across,
  };
};

/** Families nothing joins are headed as such where each is smaller than this share of the largest. */
const SMALL_SHARE = 0.25;
/** The heading stands this far above them. */
const HEAD_LIFT = 7;
/** Years of birth are named in tens. */
const DECADE = 10;

/**
 * The generations of the largest family, each with the time it was born in
 * ("um 1850") in the margin and every other one on its band; and a heading
 * over whoever nothing joins to it. `sizes` says how many of the boxes, from
 * the first on, each family has.
 */
const inGenerations = (
  drawing: Drawing,
  [first = 0, second = 0]: readonly number[],
  snapshot: TreeSnapshot,
  words: PosterWords
): { drawing: Drawing; rows: RowLabel[]; bands: Band[] } => {
  const main = drawing.boxes.slice(0, first);
  const labels = [...rowsOf(main)].flatMap(([generation, { top }]) => {
    const years = birthYears(
      snapshot,
      main
        .filter(
          (box) =>
            box.generation === generation &&
            // Whoever's years are not to be told has none in `words`.
            words.years(box.personId) !== ""
        )
        .map((box) => box.personId)
    ).toSorted((a, b) => a - b);
    const middle = years[Math.floor(years.length / 2)];
    return middle === undefined
      ? []
      : [
          {
            boxes: keysIn(main, generation),
            label: words.around(Math.round(middle / DECADE) * DECADE),
            y: top + BASE_HEIGHT / 2,
          },
        ];
  });
  const { drawing: aside, rows } = inMargin(drawing, labels, words);
  const family = { ...aside, boxes: aside.boxes.slice(0, first) };
  const rest = aside.boxes.slice(first);
  const heading: RowLabel[] =
    rest.length > 0 && second < first * SMALL_SHARE
      ? [
          {
            boxes: [],
            label: words.apart,
            x: aside.width / 2,
            y: Math.min(...rest.map(({ y }) => y)) - HEAD_LIFT,
          },
        ]
      : [];
  return {
    bands: rowsOf(main).size > 1 ? straightBands(family, false) : [],
    drawing: aside,
    rows: [...rows, ...heading],
  };
};

/** Everyone laid out with boxes of one width. */
interface Everyone {
  drawing: Drawing;
  /** How many boxes each family has, the largest first. */
  sizes: number[];
  /** How high brothers and sisters are piled in it. */
  pile: number;
  /** Heights of the names at scale 1, in mm, the smallest first. */
  names: number[];
}

/** Everyone in boxes of `boxWidth` mm, in the piles that let them be printed largest. */
const everyoneIn = (
  boxWidth: number,
  {
    groups,
    groupOf,
    piles,
    portraitOf,
    words,
  }: {
    groups: Groups;
    groupOf: (personId: string) => number;
    /** How high piles may be: each is tried. */
    piles: readonly number[];
    portraitOf: (personId: string) => Pictured | null;
    words: PosterWords;
  }
): Everyone => {
  const nodes = new Map(
    [...groups.boxes.values()].map(({ id, partners }) => [
      id,
      roomForNames(
        {
          children: [],
          from: groups.from.get(id) ?? null,
          hue: groupOf(id),
          partners,
          personId: id,
        },
        words,
        portraitOf,
        boxWidth
      ),
    ])
  );
  const nets = netsOf(groups, {
    // Room for the year they married.
    coupleGap: 15,
    headOf: () => boxWidth / 2,
    heightOf: (id) => {
      const node = nodes.get(id);
      return node ? heightOf(node) : BASE_HEIGHT;
    },
    rowGap: GAP_Y,
    widthOf: () => boxWidth,
  });
  /** Each family by itself, the largest first. */
  const drawn = (most: number): Drawing[] =>
    nets(most)
      .toSorted((a, b) => b.boxes.length - a.boxes.length)
      .map((net): Drawing => ({
        boxes: net.boxes.flatMap(({ id, rank, x, y }): PlacedBox[] => {
          const node = nodes.get(id);
          return node
            ? [
                {
                  from: node.from,
                  generation: -rank,
                  height: heightOf(node),
                  hue: node.hue,
                  key: id,
                  partners: node.partners,
                  personId: id,
                  ...picturedOf(node),
                  width: boxWidth,
                  x,
                  y,
                },
              ]
            : [];
        }),
        couples: net.couples,
        height: net.height,
        lines: net.lines.map(({ loose, of, ...line }) => ({
          ...line,
          dashed: loose,
          hue: of ? groupOf(of) : OTHER,
        })),
        width: net.width,
      }));
  let best = EMPTY;
  let sizes: number[] = [];
  let pile = 1;
  for (const most of piles) {
    const families = drawn(most);
    const next = stacked(families);
    if (sizes.length === 0 || onSheet(next) > onSheet(best)) {
      best = next;
      pile = most;
      sizes = families.map((family) => family.boxes.length);
    }
  }
  return {
    drawing: best,
    names: [...nodes.keys()]
      .map((id) => boxName(words.name(id), words.width, boxWidth).fontSize)
      .toSorted((a, b) => a - b),
    pile,
    sizes,
  };
};

/** The smallest name and the one that nearly all of them reach, in points on A0. */
const namesOnA0 = ({ drawing, names }: Everyone) => {
  const scale = onSheet(drawing) * A0_ROOM;
  return {
    least: pointsOf(names[0] ?? NAME_SIZE, scale),
    most: pointsOf(goodSize(names), scale),
  };
};

/**
 * Everyone in the usual boxes, or in narrower ones where the tree is so wide
 * that its names would be small even on A0 and they come out clearly larger;
 * no name may be printed smaller for it.
 */
const widthFor = (
  count: number,
  inWidth: (boxWidth: number, piles: readonly number[]) => Everyone
): Everyone => {
  const large = count > MANY_BOXES;
  const usual = inWidth(BOX_WIDTH, large ? HIGH_PILES : PILES);
  const { least, most } = namesOnA0(usual);
  if (most >= LARGE_ENOUGH) {
    return usual;
  }
  let best = usual;
  let size = most * NARROW_GAIN;
  // So many persons are always too wide for the width between.
  for (const width of large ? [NARROWEST] : NARROW_WIDTHS) {
    // The piles that suit the usual boxes suit narrower ones: not tried anew.
    const tried = inWidth(width, [usual.pile]);
    const now = namesOnA0(tried);
    if (now.most > size && now.least >= least) {
      best = tried;
      size = now.most;
    }
  }
  return best;
};

/**
 * Everyone: every person once and every family joined to those it married
 * into, the generations in rows, coloured like the stems.
 */
const everyonePoster = (
  snapshot: TreeSnapshot,
  options: BuildOptions,
  portraitOf: (personId: string) => Pictured | null
): Built => {
  const { words } = options;
  const kin = kinOf(snapshot);
  const groups = groupsOf(kin);
  const { groupOf, legend } = everyoneColours(
    snapshot,
    options,
    words,
    (tree) => [...(tree === snapshot ? kin : kinOf(tree)).boxes.keys()]
  );
  const { drawing: best, sizes } = widthFor(
    groups.boxes.size,
    (boxWidth, piles) =>
      everyoneIn(boxWidth, { groupOf, groups, piles, portraitOf, words })
  );
  const { drawing, rows, bands } = inGenerations(
    options.card ? best : aired(best),
    sizes,
    snapshot,
    words
  );
  return { ...treeLayout(drawing), bands, groups: legend, net: true, rows };
};

/**
 * A tree around one person: ancestors above, descendants below or both,
 * the person in the middle with their brothers and sisters, the
 * generations named in the margin and coloured by side and branch.
 */
const treePoster = (snapshot: TreeSnapshot, options: BuildOptions): Built => {
  const { part, rootId, generations, words } = options;
  const portraitOf = portraitsIn(snapshot, options.portraits === true);
  if (part === "everyone") {
    return everyonePoster(snapshot, options, portraitOf);
  }
  const up =
    part === "descendants"
      ? null
      : roomForNames(
          ancestorTree(
            snapshot,
            rootId,
            generations,
            generationsUp(snapshot, rootId)
          ),
          words,
          portraitOf,
          BOX_WIDTH
        );
  // Numbered by all their children: a child left out changes no colour.
  const children = partnersAndChildren(
    options.before ?? snapshot,
    rootId
  ).children.map(({ id }) => id);
  const firstBranch = up ? SIDES : 0;
  const down =
    part === "ancestors"
      ? null
      : roomForNames(
          descendantTree(
            snapshot,
            rootId,
            generations,
            { beside: new Set(), own: new Set() },
            OTHER,
            (id) => firstBranch + children.indexOf(id)
          ),
          words,
          portraitOf,
          BOX_WIDTH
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
  const besideKin = (drawn: Drawing): Drawing =>
    up && up.children.length > 0
      ? withSiblings(
          drawn,
          snapshot,
          rootId,
          options.siblings,
          options.otherParents && form !== "arc"
        )
      : drawn;
  const beside = besideKin(marked);
  // On arcs the person stays in the middle with their siblings in a row.
  const withKin =
    form === "arc"
      ? besideKin(onArcs(marked, beside.boxes.length > marked.boxes.length))
      : beside;
  const spreads = !options.card && (form === "classic" || form === "staggered");
  const roomy = spreads ? aired(withKin) : withKin;
  const { drawing, rows, bands } = laidOut(roomy, form, words);
  return {
    ...treeLayout(drawing),
    bands,
    groups: treeGroups(up, down, drawing.boxes, words),
    rows,
  };
};

const fanPoster = (snapshot: TreeSnapshot, options: BuildOptions): Built => {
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
    options.emptyFields,
    options.before
  );
  const ring = options.umfeld
    ? umfeldRing(
        snapshot,
        options.rootId,
        fan,
        options.words.name,
        options.words.width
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
  options: BuildOptions,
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
  options: BuildOptions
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
    options: BuildOptions,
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
  if (!(
    tellsDates(snapshot, first, livingYears) &&
    tellsDates(snapshot, second, livingYears)
  )) {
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
export const drawnIn = (
  built: Pick<Built, "boxes" | "fan" | "sun" | "timeline">
): Set<string> => {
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

/** A poster of everyone in its tree, whose drawing need not be asked who it shows. */
const showsWholeTree = (options: PosterOptions): boolean =>
  options.kind === "stems" ||
  (options.kind === "tree" && options.part === "everyone") ||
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
  const { tree: every } = castOf(snapshot, {
    ...options,
    include: INCLUDE_ALL,
  });
  if (whole) {
    return countsAmong(members, new Set(every.persons.keys()));
  }
  return countsAmong(members, drawnIn(BUILDERS[options.kind](every, options)));
};

/** Writes into the boxes; a name too long for its box is set smaller, and the paper advice counts it so. */
const lettered = (built: Built, words: PosterWords): Lettered => {
  if (built.boxes.length === 0) {
    return { ...built, boxes: [] };
  }
  const boxes = built.boxes.map((box): PosterBox => ({
    ...box,
    text: {
      name: words.name(box.personId),
      partners: box.partners.map((id) => ({
        name: words.shortName(id),
        years: words.years(id),
      })),
      years: words.years(box.personId),
    },
  }));
  return {
    ...built,
    boxes,
    nameSizes: boxes
      .map((box) => nameIn(box, words.width).fontSize)
      .toSorted((a, b) => a - b),
  };
};

export const layoutPoster = (
  snapshot: TreeSnapshot,
  options: PosterOptions,
  onProgress?: Progress
): PosterLayout => {
  const { before, left, members, tree } = castOf(snapshot, options);
  const words: PosterWords = {
    ...options.words,
    years: (personId) =>
      tellsDates(snapshot, personId, options.livingYears)
        ? options.words.years(personId)
        : "",
  };
  const drawn = BUILDERS[options.kind](
    tree,
    {
      ...options,
      // The colours go by the tree with everyone still in it: a family
      // left out must not change those of the others.
      ...(options.gone.size > 0 ? { before } : {}),
      words,
    },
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
  const built = lettered(laid, words);
  const groups = built.groups.map((entry) => ({
    ...entry,
    width: words.width(entry.label),
  }));
  const who = {
    included: includedOn(snapshot, options, members, {
      built: drawn,
      shown: tree,
    }),
    left,
  };
  if (!options.legend) {
    return { ...built, ...who, groups, legend: [] };
  }
  const placed = withLegend({ ...built, groups });
  return {
    ...placed,
    ...who,
    footLegend: shortLegend(placed.legend, words),
  };
};
