import { birthOf, deathOf, placeLabel, primaryName } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import { isExactEvent, yearOfEvent } from "../../lib/event-year";
import { groupBy } from "../../lib/group-by";
import { countKeys, groupsOf, OTHER } from "./colours";
import type { LegendEntry } from "./colours";
import type { Measure } from "./metrics";
import { inTimeOrder, periodsOf } from "./periods";
import type { Periods, PosterPeriod } from "./periods";
import { ancestorsOf, familyOf, namesOf } from "./rings";
import type { Descent, Family, Names, NameWords } from "./rings";
import { lineageFinder, stemFinder } from "./sun";
import type { SunColouring, SunWords } from "./sun";

/**
 * Lives on a time axis: every person a bar from birth to death, one row
 * each, children near their parents and partners next to each other, so
 * that a family reads as a band that runs through the centuries. Rows are
 * shared wherever lives do not overlap. In millimetres at scale 1.
 */
type TimelinePart = "ancestors" | "descendants" | "everyone";

/** Millimetres per year, height of a row and of its bar, size of a name. */
const YEAR = 2;
/**
 * A family of few lives would be a thin strip at `YEAR`: its years move
 * closer, step by step, until the drawing is no more than `WIDEST` times as
 * wide as high, so it fills a sheet and its names come out larger on it.
 */
const YEAR_STEPS = [1.6, 1.25, 1, 0.8] as const;
const WIDEST = 3.2;
export const ROW = 3.6;
const BAR = 2.8;
export const TIMELINE_FONT = 2.2;
const BAR_GROWTH = 1.5;
/** Bars grow a little with their rows, never into each other. */
export const barHeight = (pitch: number): number =>
  Math.min(BAR * BAR_GROWTH, pitch - (ROW - BAR));
/** The years after a name: this share of the name's height, this far behind it, in mm. */
export const YEARS_SHARE = 0.82;
export const YEARS_GAP = 1.3;

/** How wide a bar's name is with its years, in the drawing's millimetres. */
export const barNameWidth = (
  { strong, text, years }: Pick<TimelineBar, "strong" | "text" | "years">,
  measure: Measure
): number =>
  measure(text, strong) * TIMELINE_FONT +
  (years ? YEARS_GAP + measure(years) * TIMELINE_FONT * YEARS_SHARE : 0);
/** The name stands in from the start of its bar. */
export const NAME_PAD = 0.8;
const PAD = NAME_PAD;
export const GAP = 1.5;
/** Room above and below the rows for the years. */
export const AXIS = 14;
/** Room left and right of the lives, in mm. */
const MARGIN = 8;
/** A generation, to guess a birth from a parent's or child's. */
const GENERATION = 30;
/** A life without a known end is drawn this long, fading out. */
const GUESSED_LIFE = 65;
const OLDEST = 100;
const GUESS_ROUNDS = 6;
/** A family takes new rows under its own up to this far, then right under the parent. */
const FAMILY_ROWS = 6;

/** Times every family lived through: shown where the poster reaches them. */
export const ERAS = [
  { from: 1618, id: "thirtyYears", to: 1648 },
  { from: 1756, id: "sevenYears", to: 1763 },
  { from: 1803, id: "napoleon", to: 1815 },
  { from: 1816, id: "noSummer", to: 1817 },
  { from: 1848, id: "revolution", to: 1849 },
  { from: 1914, id: "worldWar1", to: 1918 },
  { from: 1939, id: "worldWar2", to: 1945 },
  { from: 1961, id: "wall", to: 1989 },
] as const;
export type EraId = (typeof ERAS)[number]["id"];

export interface TimelineBar {
  personId: string;
  row: number;
  x0: number;
  x1: number;
  /** The birth is guessed or only roughly known: the bar fades in. */
  fadeIn: boolean;
  /** The death is guessed or only roughly known: the bar fades out. A life
   * that may still go on runs solid to today. */
  fadeOut: boolean;
  text: string;
  /** The years of the life, set small after the name; empty where none are shown. */
  years: string;
  group: number;
  /** A parent of the person: the colours of the two sides above, blended. */
  pair?: readonly [number, number];
  married: boolean;
  strong: boolean;
  /** How far the bar and its name take up the row. */
  reach: number;
  /** Where its name begins on a sheet to fold, moved past a crease; else at the bar's start. */
  nameX?: number;
}

/**
 * The line that joins the children a couple had in one year to both of them:
 * it runs down at `x`, a little before their births, and bends into the start
 * of every child's bar.
 */
interface TimelineLink {
  x: number;
  /** Where the children's bars begin. */
  born: number;
  /** Where the parents' bars lie: a parent may be dead by then, or drawn no older than the child. */
  parents: Pick<TimelineBar, "reach" | "row" | "x0" | "x1">[];
  /** The rows of the children. */
  children: number[];
}

interface TimelineEra {
  id: EraId;
  x0: number;
  x1: number;
}

export interface TimelineLayout {
  bars: TimelineBar[];
  links: TimelineLink[];
  eras: TimelineEra[];
  /** Years with a line; every fifth is written. */
  ticks: { x: number; year: number; major: boolean }[];
  rows: number;
  /** Distance from one row to the next: `ROW`, more where the paper has room. */
  pitch: number;
  width: number;
  height: number;
  shown: number;
  /** Persons left out because no year of theirs is known or can be guessed. */
  undated: number;
  legend: LegendEntry[];
  /** Everyone is shown with one person's blood line marked: the rest step back. */
  marked: boolean;
}

export interface TimelineWords
  extends NameWords, Pick<SunWords, "century" | "unknown"> {
  /** How wide a text is in the poster's font, in font heights. */
  width: Measure;
  /** The years of a life as printed after its name. */
  years: (personId: string) => string;
  /** Legend for a stem, a grandparent's side or a child's branch. */
  stem: (name: string) => string;
  side: (name: string) => string;
  branch: (name: string) => string;
}

/** The person and everyone descended from them. */
const descendantsFrom = (family: Family, rootId: string): Set<string> => {
  const found = new Set<string>();
  const queue = [rootId];
  for (let id = queue.pop(); id !== undefined; id = queue.pop()) {
    if (found.has(id)) {
      continue;
    }
    found.add(id);
    queue.push(...(family.children.get(id) ?? []));
  }
  return found;
};

const personsOf = (
  snapshot: TreeSnapshot,
  family: Family,
  part: TimelinePart,
  rootId: string
): string[] => {
  if (part === "everyone") {
    return [...snapshot.persons.keys()];
  }
  if (part === "ancestors") {
    return [...ancestorsOf(family, rootId)];
  }
  const found = descendantsFrom(family, rootId);
  for (const id of new Set(found)) {
    if (id !== rootId) {
      for (const partner of family.partners.get(id) ?? []) {
        found.add(partner);
      }
    }
  }
  return [...found];
};

interface Life {
  id: string;
  born: number;
  end: number;
  fadeIn: boolean;
  fadeOut: boolean;
}

const shifted = (year: number | undefined, by: number) =>
  year === undefined ? undefined : year + by;

/** A birth guessed from a death, a parent, a partner or a child. */
const guessOf = (
  family: Family,
  id: string,
  death: number | undefined,
  yearOf: (id: string | undefined) => number | undefined
): number | undefined => {
  const parent = yearOf(family.father.get(id)) ?? yearOf(family.mother.get(id));
  const known = (ids: readonly string[] | undefined) =>
    (ids ?? []).map(yearOf).find((year) => year !== undefined);
  return (
    shifted(death, -GUESSED_LIFE) ??
    shifted(parent, GENERATION) ??
    known(family.partners.get(id)) ??
    shifted(known(family.children.get(id)), -GENERATION)
  );
};

/** Births from the records, and guessed from relatives where missing. */
const livesOf = (
  snapshot: TreeSnapshot,
  family: Family,
  ids: readonly string[],
  now: number
): Life[] => {
  const known = new Map<string, number>();
  const died = new Map<string, number>();
  const exact = new Set<string>();
  for (const id of ids) {
    const birth = birthOf(snapshot, id);
    const death = deathOf(snapshot, id);
    const born = yearOfEvent(birth);
    const end = yearOfEvent(death);
    if (born !== null) {
      known.set(id, born);
    }
    if (end !== null) {
      died.set(id, end);
    }
    if (isExactEvent(birth)) {
      exact.add(`${id}:birth`);
    }
    if (isExactEvent(death)) {
      exact.add(`${id}:death`);
    }
  }
  const guessed = new Map<string, number>();
  const yearOf = (id: string | undefined) =>
    id === undefined ? undefined : (known.get(id) ?? guessed.get(id));
  for (let round = 0; round < GUESS_ROUNDS; round += 1) {
    for (const id of ids) {
      const guess =
        yearOf(id) === undefined
          ? guessOf(family, id, died.get(id), yearOf)
          : undefined;
      if (guess !== undefined) {
        guessed.set(id, guess);
      }
    }
  }
  const lives: Life[] = [];
  for (const id of ids) {
    const born = yearOf(id);
    if (born === undefined) {
      continue;
    }
    const death = died.get(id);
    // Someone with a death recorded, even without a year, is not living.
    const living = deathOf(snapshot, id) === undefined && born + OLDEST > now;
    const end = death ?? (living ? now : born + GUESSED_LIFE);
    lives.push({
      born,
      end: Math.max(end, born + 1),
      fadeIn: !exact.has(`${id}:birth`),
      fadeOut: !(living || exact.has(`${id}:death`)),
      id,
    });
  }
  return lives.toSorted((a, b) => a.born - b.born);
};

/** Each ancestor goes by the grandparent whose side they are on. */
const sideKeys = (family: Family, rootId: string): Map<string, string> => {
  const keys = new Map<string, string>();
  for (const parent of [family.father.get(rootId), family.mother.get(rootId)]) {
    if (!parent) {
      continue;
    }
    for (const grand of [
      family.father.get(parent),
      family.mother.get(parent),
    ]) {
      if (grand) {
        for (const id of ancestorsOf(family, grand)) {
          keys.set(id, grand);
        }
      }
    }
  }
  return keys;
};

/**
 * Who married into the families shown: on a poster of descendants everyone
 * who is none of them, whatever the tree knows of their own parents; else
 * whoever has no parents in the tree.
 */
const marriedInto = (
  family: Family,
  part: TimelinePart,
  rootId: string
): ((id: string) => boolean) => {
  if (part === "descendants") {
    const line = descendantsFrom(family, rootId);
    return (id) => !line.has(id);
  }
  return (id) =>
    id !== rootId && !(family.father.has(id) || family.mother.has(id));
};

/** Each descendant goes by the child of the root they descend from. */
const branchKeys = (family: Family, rootId: string): Map<string, string> => {
  const keys = new Map<string, string>();
  const queue = (family.children.get(rootId) ?? []).map(
    (child) => [child, child] as const
  );
  for (let item = queue.pop(); item; item = queue.pop()) {
    const [id, branch] = item;
    if (!keys.has(id)) {
      keys.set(id, branch);
      for (const kid of family.children.get(id) ?? []) {
        queue.push([kid, branch]);
      }
    }
  }
  return keys;
};

/** The key of a person's colour when everyone is shown, by the colouring. */
const everyoneKey = (
  snapshot: TreeSnapshot,
  family: Family,
  colouring: SunColouring,
  names: Names,
  born: Periods | null
): ((id: string) => string | null) => {
  const founder = stemFinder(family);
  if (colouring === "stem") {
    // Stems go by their surname here: many small stems share one.
    return (id) => names.surname(founder(id)) || null;
  }
  if (colouring === "origin") {
    // Where the stem's founder was born, else who married them from
    // outside the tree, as on the stems poster.
    const birthplace = (id: string) =>
      placeLabel(snapshot, birthOf(snapshot, id)?.placeId, 1) || null;
    const outside = (id: string) =>
      !(family.father.has(id) || family.mother.has(id));
    return (id) => {
      const first = founder(id);
      const partners = (family.partners.get(first) ?? []).filter(outside);
      return (
        [first, ...partners].map(birthplace).find((place) => place !== null) ??
        null
      );
    };
  }
  if (colouring === "lineage") {
    return lineageFinder(snapshot, family);
  }
  if (colouring === "surname") {
    return (id) => primaryName(snapshot, id)?.surname?.trim() || null;
  }
  return born ? born.keyOf : () => null;
};

/** The key of every person's colour, and how a key is named in the legend. */
const keysOf = (
  snapshot: TreeSnapshot,
  family: Family,
  { part, rootId, colouring, born }: TimelineColouring,
  ids: readonly string[],
  words: TimelineWords,
  names: Names
): { keyOf: Map<string, string | null>; labelOf: (key: string) => string } => {
  if (part === "ancestors") {
    return {
      keyOf: sideKeys(family, rootId),
      labelOf: (key) => words.side(names.full(key)),
    };
  }
  const keyOf = new Map<string, string | null>();
  const branches = branchKeys(family, rootId);
  const own =
    part === "descendants"
      ? (id: string) => branches.get(id) ?? null
      : everyoneKey(snapshot, family, colouring, names, born);
  for (const id of ids) {
    keyOf.set(id, own(id));
  }
  if (part === "descendants") {
    // Who married in takes the branch of their partner.
    const inSet = new Set(ids);
    const marriedIn = marriedInto(family, part, rootId);
    for (const id of ids) {
      if (marriedIn(id)) {
        const partner = (family.partners.get(id) ?? []).find(
          (other) => inSet.has(other) && !marriedIn(other)
        );
        keyOf.set(id, partner ? own(partner) : null);
      }
    }
    return { keyOf, labelOf: (key) => words.branch(names.full(key)) };
  }
  // When everyone is shown, who married in keeps the colour of where they
  // come from, as on the stems poster: so one sees where two stems meet.
  const labels: Record<SunColouring, (key: string) => string> = {
    born: (key) => born?.labelOf(key) ?? key,
    lineage: (key) => key,
    origin: (key) => key,
    stem: (key) => words.stem(key),
    surname: (key) => key,
  };
  return { keyOf, labelOf: labels[colouring] };
};

/** How everyone is coloured: what the colours stand for, whose line. */
interface TimelineChoice {
  colouring?: SunColouring;
  descent?: Descent;
  period?: PosterPeriod;
  /** The tree with whom the user left out, by which the colours go. */
  before?: TreeSnapshot;
}

/** What decides the colours of a timeline. */
interface TimelineColouring {
  part: TimelinePart;
  rootId: string;
  colouring: SunColouring;
  /** Periods of birth, for the colouring "born" of everyone. */
  born: Periods | null;
  /** Children take the colour halfway between their parents' (not by time). */
  both: boolean;
}

/** Colours and their legend: sides, branches, or stems and the like. */
const colouring = (
  snapshot: TreeSnapshot,
  family: Family,
  how: TimelineColouring,
  ids: readonly string[],
  words: TimelineWords,
  names: Names,
  /** The same with whom the user left out; without it no one is. */
  whole?: { snapshot: TreeSnapshot; family: Family; ids: readonly string[] }
): {
  groupOf: (id: string) => number;
  legend: LegendEntry[];
  pairOf: (id: string) => readonly [number, number] | null;
} => {
  const { keyOf, labelOf } = keysOf(snapshot, family, how, ids, words, names);
  const counted = (keys: typeof keyOf, among: readonly string[]) =>
    countKeys(among.map((id) => keys.get(id) ?? null));
  const counts = counted(keyOf, ids);
  const wholeCounts = whole
    ? counted(
        keysOf(whole.snapshot, whole.family, how, whole.ids, words, names)
          .keyOf,
        whole.ids
      )
    : counts;
  const inTime = how.part === "everyone" && how.colouring === "born";
  const groups =
    how.part === "ancestors"
      ? sideOrder(family, how.rootId, counts)
      : groupsOf(counts, inTime ? inTimeOrder : undefined, wholeCounts);
  const legend: LegendEntry[] = [...groups.entries()].map(([key, group]) => ({
    group,
    label: labelOf(key),
    persons: counts.get(key) ?? 0,
  }));
  const unknown = counts.get(null) ?? 0;
  if (unknown > 0 && how.part === "everyone") {
    legend.push({ group: OTHER, label: words.unknown, persons: unknown });
  }
  const groupOf = (id: string | undefined) => {
    const key = id === undefined ? null : (keyOf.get(id) ?? null);
    return key === null ? OTHER : (groups.get(key) ?? OTHER);
  };
  const parents = new Set(
    how.part === "ancestors"
      ? [family.father.get(how.rootId), family.mother.get(how.rootId)]
      : []
  );
  const blended = (id: string) =>
    how.both && how.colouring !== "born"
      ? family.father.has(id) && family.mother.has(id)
      : parents.has(id);
  return {
    groupOf,
    // The sides stand in their fixed order, like the colours.
    legend:
      how.part === "ancestors"
        ? legend.toSorted((a, b) => a.group - b.group)
        : legend,
    pairOf: (id) => {
      if (!blended(id)) {
        return null;
      }
      const first = groupOf(family.father.get(id));
      const second = groupOf(family.mother.get(id));
      if (first === OTHER && second === OTHER) {
        return null;
      }
      return [
        first === OTHER ? second : first,
        second === OTHER ? first : second,
      ];
    },
  };
};

/**
 * The grandparents' sides in a fixed order, as on the fan and the tree:
 * father's father, father's mother, mother's father, mother's mother, so
 * a side keeps its colour whichever poster shows it.
 */
const sideOrder = (
  family: Family,
  rootId: string,
  counts: ReadonlyMap<string | null, number>
): Map<string, number> => {
  const order = new Map<string, number>();
  for (const [index, parent] of [
    family.father.get(rootId),
    family.mother.get(rootId),
  ].entries()) {
    for (const [offset, grand] of [
      parent && family.father.get(parent),
      parent && family.mother.get(parent),
    ].entries()) {
      if (grand && counts.has(grand)) {
        order.set(grand, index * 2 + offset);
      }
    }
  }
  return order;
};

interface Rows {
  bars: TimelineBar[];
  rowOf: Map<string, number>;
  /** Where each row is taken up to. */
  ends: number[];
}

/** A child or partner takes a free row at most this far from its own. */
const NEAR_ROWS = 15;

/** One row of the timeline; rows are inserted between others as lives need them. */
interface Lane {
  end: number;
}

/**
 * Puts every life, oldest first, in a free row near where it belongs: just
 * under the parent whose line it carries on, next to a partner, else near
 * the last of its colour. Where no row is free close by, a new one is put
 * in under the family, so a child never stands far from its parent.
 */
const placeRows = (
  lives: readonly Life[],
  family: Family,
  draw: (life: Life, row: number) => TimelineBar
): Rows => {
  const lanes: Lane[] = [];
  const laneOf = new Map<string, Lane>();
  /** The lowest row a family has taken so far, to put the next one under. */
  const lastOf = new Map<Lane, Lane>();
  const groupLanes = new Map<number, Lane>();
  const sketches: TimelineBar[] = [];
  const byId = new Map(lives.map((life) => [life.id, life]));
  const marriedIn = (id: string) =>
    !(family.father.has(id) || family.mother.has(id));
  const kin = (id: string): Lane | undefined => {
    const parent =
      family.line.get(id) ?? family.father.get(id) ?? family.mother.get(id);
    const parentLane = parent === undefined ? undefined : laneOf.get(parent);
    if (parentLane) {
      return parentLane;
    }
    for (const partner of family.partners.get(id) ?? []) {
      const lane = laneOf.get(partner);
      if (lane) {
        return lane;
      }
    }
    return undefined;
  };
  /** Where a new row goes: under the family, unless it has grown too far. */
  const below = (near: Lane | undefined): number => {
    if (!near) {
      return lanes.length;
    }
    const top = lanes.indexOf(near);
    const last = lanes.indexOf(lastOf.get(near) ?? near);
    return (last - top < FAMILY_ROWS ? last : top) + 1;
  };
  /** The free row nearest `wanted`, less than `limit` away; the upper one on a tie. */
  const freeNear = (
    wanted: number,
    limit: number,
    x0: number
  ): Lane | undefined => {
    const free = (index: number) => {
      const lane = lanes[index];
      return lane && lane.end + GAP <= x0 ? lane : undefined;
    };
    const first = Math.ceil(wanted);
    for (let step = 0; ; step += 1) {
      const up = first - 1 - step;
      const down = first + step;
      if (Math.min(wanted - up, down - wanted) >= limit) {
        return undefined;
      }
      if (up < 0 && down >= lanes.length) {
        return undefined;
      }
      const found =
        (wanted - up < limit ? free(up) : undefined) ??
        (down - wanted < limit ? free(down) : undefined);
      if (found) {
        return found;
      }
    }
  };
  /**
   * A row right next to `spouse`: the one under it or the one above where
   * free, else a new one put in under it, so a couple always stands
   * together and every child can be joined to both.
   */
  const beside = (spouse: Lane, x0: number): Lane => {
    const at = lanes.indexOf(spouse);
    const free = [lanes[at + 1], lanes[at - 1]].find(
      (lane) => lane && lane.end + GAP <= x0
    );
    if (free) {
      return free;
    }
    const lane = { end: Number.NEGATIVE_INFINITY };
    lanes.splice(at + 1, 0, lane);
    return lane;
  };
  const put = (life: Life, spouse?: Lane): void => {
    const sketch = draw(life, 0);
    const near = spouse ?? kin(life.id);
    const home = near ?? groupLanes.get(sketch.group);
    const wanted = home ? lanes.indexOf(home) + 0.5 : lanes.length;
    let lane = spouse
      ? beside(spouse, sketch.x0)
      : freeNear(
          wanted,
          near ? NEAR_ROWS + 0.5 : Number.POSITIVE_INFINITY,
          sketch.x0
        );
    if (!lane) {
      lane = { end: Number.NEGATIVE_INFINITY };
      lanes.splice(below(near), 0, lane);
    }
    if (near) {
      const last = lastOf.get(near) ?? near;
      if (lanes.indexOf(lane) > lanes.indexOf(last)) {
        lastOf.set(near, lane);
      }
    }
    lane.end = sketch.reach;
    laneOf.set(life.id, lane);
    groupLanes.set(sketch.group, lane);
    sketches.push(sketch);
  };
  /** Someone who married in waits for the partner of the family's blood. */
  const waits = (id: string) =>
    marriedIn(id) &&
    (family.partners.get(id) ?? []).some(
      (partner) => byId.has(partner) && !marriedIn(partner)
    );
  for (const life of lives) {
    if (laneOf.has(life.id) || waits(life.id)) {
      continue;
    }
    put(life);
    for (const partner of family.partners.get(life.id) ?? []) {
      const other = byId.get(partner);
      if (other && !laneOf.has(partner) && marriedIn(partner)) {
        put(other, laneOf.get(life.id));
      }
    }
  }
  for (const life of lives) {
    if (!laneOf.has(life.id)) {
      put(life);
    }
  }
  const rowOfLane = new Map(lanes.map((lane, index) => [lane, index]));
  const rowOf = new Map<string, number>();
  for (const [id, lane] of laneOf) {
    rowOf.set(id, rowOfLane.get(lane) ?? 0);
  }
  return {
    bars: sketches.map((sketch) => ({
      ...sketch,
      row: rowOf.get(sketch.personId) ?? 0,
    })),
    ends: lanes.map((lane) => lane.end),
    rowOf,
  };
};

/** How far a life is moved at most, in rows, to come closer to its kin. */
const RELAX_REACH = 12;
/** Rounds of moving lives and rows closer to their kin. */
const RELAX_ROUNDS = 12;

/**
 * Who a life is drawn near, with how much it counts: its parents and
 * children once, a partner it had children with twice (a child's two
 * lines start from both).
 */
const kinOf = (family: Family, shown: ReadonlySet<string>) => {
  const kin = new Map<string, { id: string; weight: number }[]>();
  const add = (one: string, other: string, weight: number) => {
    if (!(shown.has(one) && shown.has(other))) {
      return;
    }
    kin.set(one, [...(kin.get(one) ?? []), { id: other, weight }]);
    kin.set(other, [...(kin.get(other) ?? []), { id: one, weight }]);
  };
  for (const id of shown) {
    for (const parent of [family.father.get(id), family.mother.get(id)]) {
      if (parent !== undefined) {
        add(id, parent, 1);
      }
    }
  }
  for (const id of shown) {
    const children = new Set(family.children.get(id));
    for (const partner of family.partners.get(id) ?? []) {
      const shared = (family.children.get(partner) ?? []).some((child) =>
        children.has(child)
      );
      if (id < partner) {
        add(id, partner, shared ? 2 : 1);
      }
    }
  }
  return kin;
};

/** The rows as moved, with rows left empty taken out. */
const withoutGaps = (rows: Rows, rowOf: ReadonlyMap<string, number>): Rows => {
  const reach = new Map(rows.bars.map((bar) => [bar.personId, bar.reach]));
  const used = [...new Set(rowOf.values())].toSorted((a, b) => a - b);
  const renumber = new Map(used.map((row, index) => [row, index]));
  const ends = Array.from(
    { length: used.length },
    () => Number.NEGATIVE_INFINITY
  );
  const placed = new Map<string, number>();
  for (const [id, row] of rowOf) {
    const at = renumber.get(row) ?? 0;
    placed.set(id, at);
    ends[at] = Math.max(ends[at] ?? 0, reach.get(id) ?? 0);
  }
  return {
    bars: rows.bars.map((bar) => ({
      ...bar,
      row: placed.get(bar.personId) ?? bar.row,
    })),
    ends,
    rowOf: placed,
  };
};

/**
 * Brings every life closer to its kin after the first placing: whole rows
 * are put in the order of where their lives' kin stand, then each life
 * moves to a free row nearer them, round after round while that shortens
 * the lines. So no line runs further than the lives force it to, and none
 * has to be cut short.
 */
const relaxRows = (rows: Rows, family: Family): Rows => {
  const bars = new Map(rows.bars.map((bar) => [bar.personId, bar]));
  const kin = kinOf(family, new Set(bars.keys()));
  const rowOf = new Map(rows.rowOf);
  const count = rows.ends.length;
  const members = (): Set<string>[] => {
    const list = Array.from({ length: count }, () => new Set<string>());
    for (const [id, row] of rowOf) {
      list[row]?.add(id);
    }
    return list;
  };
  const total = () => {
    let sum = 0;
    for (const [id, row] of rowOf) {
      for (const { id: other, weight } of kin.get(id) ?? []) {
        sum += weight * Math.abs(row - (rowOf.get(other) ?? row));
      }
    }
    return sum;
  };
  // Where the kin of the life being moved stand, looked up once for all the
  // rows it could take; loops, not `reduce`: asked hundreds of thousands of times.
  const theirs: number[] = [];
  const pulls: number[] = [];
  const costAt = (row: number): number => {
    let sum = 0;
    for (let index = 0; index < theirs.length; index += 1) {
      sum += (pulls[index] ?? 0) * Math.abs(row - (theirs[index] ?? row));
    }
    return sum;
  };
  const fits = (id: string, row: Set<string> | undefined): boolean => {
    const bar = bars.get(id);
    if (!(bar && row)) {
      return false;
    }
    for (const other of row) {
      const them = bars.get(other);
      if (
        other !== id &&
        them &&
        bar.x0 < them.reach + GAP &&
        them.x0 < bar.reach + GAP
      ) {
        return false;
      }
    }
    return true;
  };
  for (let round = 0; round < RELAX_ROUNDS; round += 1) {
    const before = total();
    // Rows in the order of where their lives' kin stand.
    const lists = members();
    const centre = lists.map((list, index) => {
      let sum = 0;
      let weights = 0;
      for (const id of list) {
        for (const { id: other, weight } of kin.get(id) ?? []) {
          sum += weight * (rowOf.get(other) ?? index);
          weights += weight;
        }
      }
      return weights > 0 ? sum / weights : index;
    });
    const order = lists
      .map((_, index) => index)
      .toSorted((a, b) => (centre[a] ?? a) - (centre[b] ?? b) || a - b);
    const saved = new Map(rowOf);
    for (const [row, old] of order.entries()) {
      for (const id of lists[old] ?? []) {
        rowOf.set(id, row);
      }
    }
    if (total() > before) {
      for (const [id, row] of saved) {
        rowOf.set(id, row);
      }
    }
    // Each life to the free row nearest its kin.
    const rowsNow = members();
    let moved = false;
    for (const id of rowOf.keys()) {
      const from = rowOf.get(id) ?? 0;
      theirs.length = 0;
      pulls.length = 0;
      for (const { id: other, weight } of kin.get(id) ?? []) {
        const row = rowOf.get(other);
        if (row !== undefined) {
          theirs.push(row);
          pulls.push(weight);
        }
      }
      let best = from;
      let bestCost = costAt(from);
      const low = Math.max(0, from - RELAX_REACH);
      const high = Math.min(count - 1, from + RELAX_REACH);
      for (let row = low; row <= high; row += 1) {
        const cost = costAt(row);
        if (cost < bestCost && fits(id, rowsNow[row])) {
          best = row;
          bestCost = cost;
        }
      }
      if (best !== from) {
        rowsNow[from]?.delete(id);
        rowsNow[best]?.add(id);
        rowOf.set(id, best);
        moved = true;
      }
    }
    if (!moved && total() >= before) {
      break;
    }
  }
  return withoutGaps(rows, rowOf);
};

/**
 * How far before a birth its line runs (less than `GAP`, so the life before in
 * the row is clear of it), and the next ones where that place is taken, in mm.
 */
const LANE_FIRST = 1;
const LANE_STEP = 1.2;
/** The places a line can take before a birth. */
const LANES = 5;
/** Lines closer than this read as one, in mm. */
const LINES_APART = 0.7;
/**
 * What speaks against a place for a line: running on another family's line
 * (and more for every row of it), along the start of a bar that is not its
 * own, over the life before in a child's row, and lying further out.
 */
const COST_ON_LINE = 100;
const COST_ALONG_BAR = 3;
const COST_ON_LIFE = 3;
const COST_FURTHER = 1;

/** Things by their place along the axis, to find the few near one. */
class Along<T extends { x: number }> {
  readonly #near = new Map<number, T[]>();

  add(item: T): void {
    const key = Math.floor(item.x / LINES_APART);
    const list = this.#near.get(key);
    if (list) {
      list.push(item);
    } else {
      this.#near.set(key, [item]);
    }
  }

  /** Calls `visit` with everything less than `LINES_APART` from `x`. */
  near(x: number, visit: (item: T) => void): void {
    const key = Math.floor(x / LINES_APART);
    for (let at = key - 1; at <= key + 1; at += 1) {
      for (const item of this.#near.get(at) ?? []) {
        if (Math.abs(item.x - x) < LINES_APART) {
          visit(item);
        }
      }
    }
  }
}

/** The children each couple had in one year, and where they and their parents stand. */
const siblingsOf = (rows: Rows, family: Family): Omit<TimelineLink, "x">[] => {
  const siblings = new Map<string, Omit<TimelineLink, "x">>();
  const bars = new Map(rows.bars.map((bar) => [bar.personId, bar]));
  for (const { personId, row, x0 } of rows.bars) {
    const father = family.father.get(personId);
    const mother = family.mother.get(personId);
    const parents = [father, mother].flatMap((id) => {
      const bar = id === undefined ? undefined : bars.get(id);
      return bar
        ? [{ reach: bar.reach, row: bar.row, x0: bar.x0, x1: bar.x1 }]
        : [];
    });
    if (parents.length === 0) {
      continue;
    }
    const key = `${father}:${mother}:${x0}`;
    const known = siblings.get(key);
    if (known) {
      known.children.push(row);
    } else {
      siblings.set(key, { born: x0, children: [row], parents });
    }
  }
  return [...siblings.values()];
};

/**
 * The children of a couple born in one year share one line. Where several
 * families had children in the same year (every "about 1900" falls on it),
 * their lines would lie on each other: each takes a place of its own then,
 * side by side before the births, the short ones closest, so that every line
 * can be followed from the parents to their children.
 */
const linksOf = (rows: Rows, family: Family): TimelineLink[] => {
  const livesIn = groupBy(rows.bars, (bar) => bar.row);
  const starts = new Along<{ x: number; row: number }>();
  for (const bar of rows.bars) {
    starts.add({ row: bar.row, x: bar.x0 });
  }
  const taken = new Along<{ x: number; top: number; bottom: number }>();
  const lines = siblingsOf(rows, family)
    .map((siblings) => {
      const through = [
        ...siblings.parents.map((parent) => parent.row),
        ...siblings.children,
      ];
      return {
        bottom: Math.max(...through),
        siblings,
        top: Math.min(...through),
      };
    })
    .toSorted((a, b) => a.bottom - a.top - (b.bottom - b.top));
  const costOf = (
    { siblings, top, bottom }: (typeof lines)[number],
    x: number
  ): number => {
    let cost = 0;
    taken.near(x, (other) => {
      const shared =
        Math.min(bottom, other.bottom) - Math.max(top, other.top) + 1;
      if (shared > 0) {
        cost += COST_ON_LINE + shared;
      }
    });
    starts.near(x, ({ row }) => {
      if (row >= top && row <= bottom) {
        cost += COST_ALONG_BAR;
      }
    });
    for (const row of siblings.children) {
      const onLife = livesIn
        .get(row)
        ?.some((bar) => bar.x0 < siblings.born && bar.reach > x);
      cost += onLife ? COST_ON_LIFE : 0;
    }
    return cost;
  };
  return lines.map((line) => {
    const { siblings, top, bottom } = line;
    let best = siblings.born - LANE_FIRST;
    let least = Number.POSITIVE_INFINITY;
    for (let lane = 0; lane < LANES; lane += 1) {
      const x = siblings.born - LANE_FIRST - lane * LANE_STEP;
      const cost = costOf(line, x) + lane * COST_FURTHER;
      if (cost < least) {
        least = cost;
        best = x;
      }
    }
    taken.add({ bottom, top, x: best });
    return { ...siblings, x: best };
  });
};

/** Rows grow apart at most this much to fill a sheet. */
const MOST_STRETCH = 2.5;

/** The middle of row `row`, rows `pitch` apart. */
export const rowY = (row: number, pitch: number): number =>
  AXIS + row * pitch + pitch / 2;

/**
 * A timeline is long and low; on a sheet that is higher than it, its rows
 * move apart (up to `MOST_STRETCH`) so the lives fill the paper instead of
 * a thin strip in the middle. `room` is the height there is, at scale 1.
 */
export const stretchTimeline = (
  timeline: TimelineLayout,
  room: number
): TimelineLayout => {
  if (timeline.rows === 0) {
    return timeline;
  }
  const wanted = (room - 2 * AXIS) / (timeline.rows * ROW);
  const stretch = Math.min(MOST_STRETCH, Math.max(1, wanted));
  const pitch = ROW * stretch;
  return { ...timeline, height: 2 * AXIS + timeline.rows * pitch, pitch };
};

/** Who a part of `snapshot` shows, and the family lines they are followed by. */
const shownOf = (
  snapshot: TreeSnapshot,
  part: TimelinePart,
  rootId: string,
  descent: TimelineChoice["descent"] = "father"
) => {
  const family = familyOf(snapshot, part === "everyone" ? descent : undefined);
  return { family, ids: personsOf(snapshot, family, part, rootId), snapshot };
};

/** The periods of birth the colours stand for, where they do. */
const bornIn = (
  part: TimelinePart,
  how: TimelineChoice["colouring"],
  snapshot: TreeSnapshot,
  words: Pick<TimelineWords, "century">,
  period: TimelineChoice["period"] = "auto"
) =>
  part === "everyone" && how === "born"
    ? periodsOf(snapshot, period, words.century)
    : null;

export const layoutTimeline = (
  snapshot: TreeSnapshot,
  rootId: string,
  part: TimelinePart,
  words: TimelineWords,
  {
    before,
    colouring: how = "stem",
    descent = "father",
    period,
  }: TimelineChoice = {},
  now = new Date().getFullYear()
): TimelineLayout => {
  // The choice of father, mother or both is offered for everyone only.
  const both = part === "everyone" && descent === "both";
  const { family, ids } = shownOf(snapshot, part, rootId, descent);
  // Following both, no parent's row comes first when a child is placed.
  const placing: Family = both ? { ...family, line: new Map() } : family;
  const names = namesOf(snapshot, words);
  const marriedIn = marriedInto(family, part, rootId);
  const lives = livesOf(snapshot, family, ids, now);
  // Everyone with a person chosen: that person's ancestors and descendants
  // stand out; otherwise the person's ancestors are set bold.
  const marked = part === "everyone" && snapshot.persons.has(rootId);
  const strong = marked
    ? new Set([
        ...ancestorsOf(family, rootId),
        ...descendantsFrom(family, rootId),
      ])
    : ancestorsOf(family, rootId);
  const born = bornIn(part, how, before ?? snapshot, words, period);
  const { groupOf, legend, pairOf } = colouring(
    snapshot,
    family,
    { born, both, colouring: how, part, rootId },
    ids,
    words,
    names,
    before && part !== "ancestors"
      ? shownOf(before, part, rootId, descent)
      : undefined
  );
  const first = Math.floor(((lives[0]?.born ?? now) - 5) / 10) * 10;
  const laid = (perYear: number): TimelineLayout => {
    const xOf = (year: number) => MARGIN + (year - first) * perYear;
    const rows = relaxRows(
      placeRows(lives, placing, (life, row) => {
        const text = names.full(life.id);
        const years = words.years(life.id);
        const x0 = xOf(life.born);
        const pair = pairOf(life.id);
        return {
          group: groupOf(life.id),
          ...(pair ? { pair } : {}),
          fadeIn: life.fadeIn,
          fadeOut: life.fadeOut,
          married: marriedIn(life.id),
          personId: life.id,
          reach: Math.max(
            xOf(life.end),
            x0 +
              PAD +
              barNameWidth(
                { strong: strong.has(life.id), text, years },
                words.width
              ) +
              PAD
          ),
          row,
          strong: strong.has(life.id),
          text,
          x0,
          x1: xOf(life.end),
          years,
        };
      }),
      family
    );
    const last = Math.max(now, ...lives.map((life) => life.end));
    const right = Math.max(xOf(last), ...rows.ends) + MARGIN;
    const ticks: TimelineLayout["ticks"] = [];
    for (let year = first; xOf(year) <= right - MARGIN; year += 10) {
      ticks.push({ major: year % 50 === 0, x: xOf(year), year });
    }
    const lastYear = first + (right - 2 * MARGIN) / perYear;
    const eras = ERAS.filter(
      (era) => era.to >= first && era.from <= lastYear
    ).map((era) => ({ id: era.id, x0: xOf(era.from), x1: xOf(era.to) }));
    return {
      bars: rows.bars,
      eras,
      height: 2 * AXIS + rows.ends.length * ROW,
      legend,
      links: linksOf(rows, family),
      marked,
      pitch: ROW,
      rows: rows.ends.length,
      shown: rows.bars.length,
      ticks,
      undated: ids.length - rows.bars.length,
      width: right,
    };
  };
  let best = laid(YEAR);
  for (const perYear of YEAR_STEPS) {
    if (best.width <= best.height * WIDEST) {
      break;
    }
    best = laid(perYear);
  }
  return best;
};

/**
 * The colour group of everyone with a box of their own in a tree of everyone,
 * and the legend, by the colouring chosen. `boxed` says who that is, `before`
 * also in the tree with whom the user left out.
 */
export const everyoneColours = (
  snapshot: TreeSnapshot,
  { before, colouring: how = "stem", descent, period }: TimelineChoice,
  words: TimelineWords,
  boxed: (snapshot: TreeSnapshot) => string[]
): Pick<ReturnType<typeof colouring>, "groupOf" | "legend"> => {
  const family = familyOf(snapshot, descent);
  return colouring(
    snapshot,
    family,
    {
      born: bornIn("everyone", how, before ?? snapshot, words, period),
      both: false,
      colouring: how,
      part: "everyone",
      rootId: "",
    },
    boxed(snapshot),
    words,
    namesOf(snapshot, words),
    before && {
      family: familyOf(before, descent),
      ids: boxed(before),
      snapshot: before,
    }
  );
};
