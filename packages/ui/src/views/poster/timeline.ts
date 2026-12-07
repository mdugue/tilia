import { birthOf, deathOf } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import { yearOfEvent } from "../../lib/event-year";
import { groupsOf, OTHER } from "./colours";
import type { LegendEntry } from "./colours";
import { ancestorsOf, familyOf, namesOf } from "./rings";
import type { Family, Names } from "./rings";

/**
 * Lives on a time axis: every person a bar from birth to death, one row
 * each, children near their parents and partners next to each other, so
 * that a family reads as a band that runs through the centuries. Rows are
 * shared wherever lives do not overlap. In millimetres at scale 1.
 */
export type TimelinePart = "ancestors" | "descendants" | "everyone";

/** Millimetres per year, height of a row and of its bar, size of a name. */
const YEAR = 2;
export const ROW = 3.6;
export const BAR = 2.8;
export const TIMELINE_FONT = 2.2;
const LETTER = 0.52;
const PAD = 0.8;
const GAP = 1.5;
/** Room above and below the rows for the years. */
export const AXIS = 14;
/** Room left and right of the lives, in mm. */
export const TIMELINE_EDGE = 8;
const MARGIN = TIMELINE_EDGE;
/** A generation, to guess a birth from a parent's or child's. */
const GENERATION = 30;
/** A life without a known end is drawn this long, fading out. */
const GUESSED_LIFE = 65;
const OLDEST = 100;
const GUESS_ROUNDS = 6;
/** Parent and child further apart than this are not joined by a line. */
const LINK_ROWS = 6;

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
  /** The birth was guessed from relatives. */
  guessedStart: boolean;
  /** No death is known: the bar fades out (or runs to today). */
  openEnd: boolean;
  text: string;
  group: number;
  married: boolean;
  strong: boolean;
  /** How far the bar and its name take up the row. */
  reach: number;
}

export interface TimelineLink {
  x: number;
  from: number;
  to: number;
}

export interface TimelineEra {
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
}

export interface TimelineWords {
  unnamed: string;
  /** Legend for a stem, a grandparent's side or a child's branch. */
  stem: (name: string) => string;
  side: (name: string) => string;
  branch: (name: string) => string;
}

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
  const found = new Set<string>();
  const queue = [rootId];
  for (let id = queue.pop(); id !== undefined; id = queue.pop()) {
    if (found.has(id)) {
      continue;
    }
    found.add(id);
    queue.push(...(family.children.get(id) ?? []));
  }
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
  guessedStart: boolean;
  openEnd: boolean;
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
  for (const id of ids) {
    const born = yearOfEvent(birthOf(snapshot, id));
    const death = yearOfEvent(deathOf(snapshot, id));
    if (born !== null) {
      known.set(id, born);
    }
    if (death !== null) {
      died.set(id, death);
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
    const end = death ?? (born + OLDEST > now ? now : born + GUESSED_LIFE);
    lives.push({
      born,
      end: Math.max(end, born + 1),
      guessedStart: !known.has(id),
      id,
      openEnd: death === undefined,
    });
  }
  return lives.toSorted((a, b) => a.born - b.born);
};

/** The founder of the stem a person belongs to: up through the father. */
const stemFounder = (family: Family) => {
  const found = new Map<string, string>();
  const find = (id: string, depth: number): string => {
    const cached = found.get(id);
    if (cached !== undefined) {
      return cached;
    }
    const parent = family.father.get(id) ?? family.mother.get(id);
    const result = parent && depth < 200 ? find(parent, depth + 1) : id;
    found.set(id, result);
    return result;
  };
  return (id: string) => find(id, 0);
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

/** Colours and their legend: stems for everyone, sides or branches otherwise. */
const colouring = (
  family: Family,
  part: TimelinePart,
  rootId: string,
  ids: readonly string[],
  words: TimelineWords,
  names: Names
): { groupOf: (id: string) => number; legend: LegendEntry[] } => {
  const keyOf = new Map<string, string | null>();
  if (part === "ancestors") {
    for (const [id, key] of sideKeys(family, rootId)) {
      keyOf.set(id, key);
    }
  } else {
    const founder = stemFounder(family);
    const branches = branchKeys(family, rootId);
    const inSet = new Set(ids);
    // The stems of everyone go by their surname: many small stems share one.
    const own = (id: string) =>
      part === "descendants"
        ? (branches.get(id) ?? null)
        : names.surname(founder(id)) || null;
    const marriedIn = (id: string) =>
      id !== rootId && !(family.father.has(id) || family.mother.has(id));
    for (const id of ids) {
      keyOf.set(id, own(id));
    }
    // Who married in takes the colour of their partner.
    for (const id of ids) {
      if (marriedIn(id)) {
        const partner = (family.partners.get(id) ?? []).find(
          (other) => inSet.has(other) && !marriedIn(other)
        );
        keyOf.set(id, partner ? own(partner) : null);
      }
    }
  }
  const counts = new Map<string | null, number>();
  for (const id of ids) {
    const key = keyOf.get(id) ?? null;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const groups = groupsOf(counts);
  const labelOf: Record<TimelinePart, (key: string) => string> = {
    ancestors: (key) => words.side(names.full(key)),
    descendants: (key) => words.branch(names.full(key)),
    everyone: (key) => words.stem(key),
  };
  const legend = [...groups.entries()].map(([key, group]) => ({
    group,
    label: labelOf[part](key),
    persons: counts.get(key) ?? 0,
  }));
  return {
    groupOf: (id) => {
      const key = keyOf.get(id) ?? null;
      return key === null ? OTHER : (groups.get(key) ?? OTHER);
    },
    legend,
  };
};

interface Rows {
  bars: TimelineBar[];
  rowOf: Map<string, number>;
  /** Where each row is taken up to. */
  ends: number[];
}

/**
 * Puts every life, oldest first, in the free row nearest to where it
 * belongs: just under a parent, next to a partner, else near the last of
 * its colour. A partner who married in follows right away.
 */
const placeRows = (
  lives: readonly Life[],
  family: Family,
  draw: (life: Life, row: number) => TimelineBar
): Rows => {
  const rowOf = new Map<string, number>();
  const ends: number[] = [];
  const bars: TimelineBar[] = [];
  const groupRows = new Map<number, number>();
  const byId = new Map(lives.map((life) => [life.id, life]));
  const marriedIn = (id: string) =>
    !(family.father.has(id) || family.mother.has(id));
  const target = (id: string, group: number): number => {
    const parent = family.father.get(id) ?? family.mother.get(id);
    const parentRow = parent === undefined ? undefined : rowOf.get(parent);
    if (parentRow !== undefined) {
      return parentRow + 0.4;
    }
    for (const partner of family.partners.get(id) ?? []) {
      const row = rowOf.get(partner);
      if (row !== undefined) {
        return row + 0.6;
      }
    }
    return groupRows.get(group) ?? 0;
  };
  const put = (life: Life): void => {
    const sketch = draw(life, 0);
    const wanted = target(life.id, sketch.group);
    let row = ends.length;
    let best = Math.abs(row - wanted);
    for (let index = 0; index < ends.length; index += 1) {
      const distance = Math.abs(index - wanted);
      if (distance < best && (ends[index] ?? 0) + GAP <= sketch.x0) {
        best = distance;
        row = index;
      }
    }
    ends[row] = sketch.reach;
    rowOf.set(life.id, row);
    groupRows.set(sketch.group, row);
    bars.push({ ...sketch, row });
  };
  for (const life of lives) {
    if (rowOf.has(life.id)) {
      continue;
    }
    put(life);
    for (const partner of family.partners.get(life.id) ?? []) {
      const other = byId.get(partner);
      if (other && !rowOf.has(partner) && marriedIn(partner)) {
        put(other);
      }
    }
  }
  return { bars, ends, rowOf };
};

/** Lines from a parent's row down to a child's, at the child's birth. */
const linksOf = (rows: Rows, family: Family): TimelineLink[] => {
  const links: TimelineLink[] = [];
  for (const bar of rows.bars) {
    for (const parent of [
      family.father.get(bar.personId),
      family.mother.get(bar.personId),
    ]) {
      const row = parent === undefined ? undefined : rows.rowOf.get(parent);
      // A line across many rows would only cross out the lives between.
      if (row !== undefined && Math.abs(row - bar.row) <= LINK_ROWS) {
        links.push({ from: row, to: bar.row, x: bar.x0 });
      }
    }
  }
  return links;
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

export const layoutTimeline = (
  snapshot: TreeSnapshot,
  rootId: string,
  part: TimelinePart,
  words: TimelineWords,
  now = new Date().getFullYear()
): TimelineLayout => {
  const family = familyOf(snapshot);
  const names = namesOf(snapshot, words.unnamed);
  const ids = personsOf(snapshot, family, part, rootId);
  const lives = livesOf(snapshot, family, ids, now);
  const strong = ancestorsOf(family, rootId);
  const { groupOf, legend } = colouring(
    family,
    part,
    rootId,
    ids,
    words,
    names
  );
  const first = Math.floor(((lives[0]?.born ?? now) - 5) / 10) * 10;
  const xOf = (year: number) => MARGIN + (year - first) * YEAR;
  const rows = placeRows(lives, family, (life, row) => {
    const text = names.full(life.id);
    const x0 = xOf(life.born);
    return {
      group: groupOf(life.id),
      guessedStart: life.guessedStart,
      married:
        life.id !== rootId &&
        !(family.father.has(life.id) || family.mother.has(life.id)),
      openEnd: life.openEnd,
      personId: life.id,
      reach: Math.max(
        xOf(life.end),
        x0 + PAD + text.length * LETTER * TIMELINE_FONT + PAD
      ),
      row,
      strong: strong.has(life.id),
      text,
      x0,
      x1: xOf(life.end),
    };
  });
  const last = Math.max(now, ...lives.map((life) => life.end));
  const right = Math.max(xOf(last), ...rows.ends) + MARGIN;
  const ticks: TimelineLayout["ticks"] = [];
  for (let year = first; xOf(year) <= right - MARGIN; year += 10) {
    ticks.push({ major: year % 50 === 0, x: xOf(year), year });
  }
  const lastYear = first + (right - 2 * MARGIN) / YEAR;
  const eras = ERAS.filter(
    (era) => era.to >= first && era.from <= lastYear
  ).map((era) => ({ id: era.id, x0: xOf(era.from), x1: xOf(era.to) }));
  return {
    bars: rows.bars,
    eras,
    height: 2 * AXIS + rows.ends.length * ROW,
    legend,
    links: linksOf(rows, family),
    pitch: ROW,
    rows: rows.ends.length,
    shown: rows.bars.length,
    ticks,
    undated: ids.length - rows.bars.length,
    width: right,
  };
};
