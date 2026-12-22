import { birthOf, placeLabel, primaryName } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import { filterYearOfEvent } from "../../lib/event-year";
import {
  alongTime,
  AT_MIDDLE,
  BINS,
  binsBetween,
  boxOf,
  inHeap,
  inIslands,
  inRows,
} from "./arrange";
import type {
  Arrangement,
  Island,
  IslandName,
  Spot,
  TimeScale,
} from "./arrange";
import { groupsOf, legendEntries, OTHER } from "./colours";
import type { LegendEntry } from "./colours";
import type { Measure } from "./metrics";
import { inTimeOrder, periodsOf } from "./periods";
import type { Periods, PosterPeriod } from "./periods";
import {
  ancestorsOf,
  CORE,
  familyOf,
  isWholeRing,
  fieldsBelow,
  otherParentIn,
  namesOf,
  radii,
  ringSegment,
  twoLines,
} from "./rings";
import type { Descent, Family, Field, NameWords, RingSegment } from "./rings";

/**
 * Everyone as sun fans: every stem (a person without parents in the tree
 * and the descendants that carry on through them, father before mother)
 * becomes a fan of its own, the founder in the middle and one ring per
 * generation, each field as wide as the descendants it leads to. The fans
 * are then pushed together like stones, the largest first, each one as
 * near the middle and the fans of its own group as it fits; they may
 * overlap by a few millimetres, and a paper-coloured edge cuts the upper
 * one cleanly off the lower. All in millimetres at scale 1.
 */

const MARGIN = 20;
const MOST_FOUNDER_FONT = 5;

/** What the colours of the fans stand for. */
export type SunColouring = "origin" | "stem" | "lineage" | "surname" | "born";
export const SUN_COLOURINGS: readonly SunColouring[] = [
  "origin",
  "stem",
  "lineage",
  "surname",
  "born",
];

export interface SunFan {
  founderId: string;
  /** Who married the founder: their place is the founder's disc. */
  partnerIds: readonly string[];
  /** Colour of the founder's disc. */
  group: number;
  x: number;
  y: number;
  segments: RingSegment[];
  /** The founder's name in lines, and the partner's first name. */
  founder: { lines: string[]; partner: string | null; fontSize: number };
  ancestor: boolean;
  /** Generations around the founder. */
  depth: number;
  /** The stem's name, bent over the fan outside its last ring. */
  crown?: SunCrown;
}

/** A stem's name over its fan: on an arc of `radius` around the fan's middle, centred at `angle`. */
export interface SunCrown {
  text: string;
  size: number;
  radius: number;
  angle: number;
}

/**
 * A parent whose children carry on in another fan (a daughter, as long as
 * stems follow the father): a line from their field to the field of the
 * partner the children stand under.
 */
export interface SunBridge {
  fromId: string;
  toId: string;
  /** The colour of the parent's field. */
  group: number;
  from: readonly [number, number];
  to: readonly [number, number];
}

interface SunLabel {
  name: string;
  /** Height of the letters. */
  size: number;
  group: number;
  x: number;
  y: number;
}

export interface SunLayout {
  fans: SunFan[];
  bridges: SunBridge[];
  /** Godparents, witnesses and other ties between persons of two fans. */
  ties: SunBridge[];
  /** Names written large behind the fans of a group (places of origin), or above its island. */
  labels: SunLabel[];
  /** The years under fans laid along time. */
  axis: SunAxis | null;
  legend: LegendEntry[];
  width: number;
  height: number;
  shown: number;
  /** Height of every name at scale 1, smallest first. */
  nameSizes: number[];
}

/** Words the layout cannot know itself. */
export interface SunWords extends NameWords {
  /** How wide a text is in the poster's font, in font heights. */
  width: Measure;
  /** "18. Jh." for 18. */
  century: (century: number) => string;
  /** "Stamm Johann Lindner" for the stem a founder begins. */
  stem: (name: string) => string;
  /** Legend for everyone whose key is not known (no place, no line). */
  unknown: string;
}

interface Stem {
  founderId: string;
  fields: Field[];
  partners: string[];
  persons: number;
  profile: Float64Array;
  radius: number;
  depth: number;
  /** How far its names reach, once they are set (see `Outline.names`). */
  names?: Float64Array;
  /** The stem's name over the fan, at an angle of the fan not yet turned. */
  crown?: SunCrown;
  /** Turned so that the crown stands on top (see `Outline.turn`). */
  turn?: number;
}

/** A stem of fewer persons says its name in its middle alone. */
const CROWN_LEAST = 5;
/** Height of a crown's letters, and the smallest it is set in, in mm. */
const CROWN_SIZE = 3.6;
const CROWN_SMALLEST = 2.6;
const CROWN_LARGEST = 8;
/** A crown's letters as a share of the fan's radius, where that is more. */
const CROWN_GROWTH = 0.085;
/** Between the last ring and the crown, and around the crown, in mm. */
const CROWN_GAP = 1.4;
const CROWN_CLEAR = 1;
/** The widest a crown bends to either side of its middle. */
const CROWN_HALF = 1.15;

/** The middle of the longest run of steps in which the fan reaches furthest. */
const widestReach = (profile: Float64Array, radius: number): number => {
  let best = { length: 0, start: 0 };
  let run = 0;
  // Twice round, so a run over the seam is found whole.
  for (let step = 0; step < 2 * BINS; step += 1) {
    if ((profile[step % BINS] ?? 0) >= radius - 1e-6) {
      run += 1;
      if (run > best.length && run <= BINS) {
        best = { length: run, start: step - run + 1 };
      }
    } else {
      run = 0;
    }
  }
  return ((best.start + best.length / 2) / BINS) * 2 * Math.PI;
};

/** Straight up from a fan's middle. */
const TOP = (3 * Math.PI) / 2;

/** Whether the fan reaches furthest everywhere within `half` of `angle`. */
const reachesAround = (stem: Stem, angle: number, half: number): boolean =>
  binsBetween(angle - half, angle + half).every(
    (at) => (stem.profile[at] ?? 0) >= stem.radius - 1e-6
  );

/**
 * The stem's name as a crown: in capitals over the fan where it reaches
 * furthest, outside its last ring. The fields inside leave the surname
 * out, so here it stands once for all of them. The fan is turned so that
 * its name stands on top as a heading, and its outline grows by the
 * crown, so no other fan lies over it. None for a small stem or a
 * name too long for the fan's edge.
 */
const crownStem = (stem: Stem, surname: string, width: Measure): void => {
  const text = surname.toUpperCase();
  if (!text || stem.persons < CROWN_LEAST || stem.depth < 1) {
    return;
  }
  const letters = width(text, true);
  const inner = stem.radius + CROWN_GAP;
  // A large stem's name is set larger, as far as the edge has room.
  const size = Math.min(
    Math.max(CROWN_SIZE, stem.radius * CROWN_GROWTH),
    CROWN_LARGEST,
    (2 * CROWN_HALF * inner) / (letters + 2 * CROWN_HALF * 0.5)
  );
  if (size < CROWN_SMALLEST) {
    return;
  }
  const radius = inner + size / 2;
  const half = (letters * size) / 2 / radius + CROWN_CLEAR / radius;
  // Over the top where the fan reaches furthest there, else where it
  // does: the fan is then turned until that is the top.
  const angle = reachesAround(stem, TOP, half)
    ? TOP
    : widestReach(stem.profile, stem.radius);
  const outer = inner + size + CROWN_CLEAR;
  for (const at of binsBetween(angle - half, angle + half)) {
    stem.profile[at] = outer;
    if (stem.names) {
      stem.names[at] = outer;
    }
  }
  stem.radius = outer;
  stem.crown = { angle, radius, size, text };
  stem.turn = TOP - angle;
};

const stemOf = (
  founderId: string,
  family: Family,
  marriedIn: Map<string, string[]>,
  seen: Set<string>
): Stem => {
  const fields = fieldsBelow(
    founderId,
    (id) => family.lineChildren.get(id) ?? [],
    (id) => marriedIn.get(id) ?? [],
    Number.POSITIVE_INFINITY,
    seen,
    otherParentIn(family)
  ).filter((field) => field.depth > 0);
  const profile = new Float64Array(BINS);
  let depth = 0;
  for (const field of fields) {
    depth = Math.max(depth, field.depth);
    const [, outer] = radii(field.depth);
    const first = Math.floor(field.from * BINS);
    const last = Math.max(first + 1, Math.ceil(field.to * BINS));
    for (let bin = first; bin < last; bin += 1) {
      profile[bin % BINS] = Math.max(profile[bin % BINS] ?? 0, outer);
    }
  }
  const partners = marriedIn.get(founderId) ?? [];
  for (const partner of partners) {
    seen.add(partner);
  }
  return {
    depth,
    fields,
    founderId,
    partners,
    persons: fields.length + 1 + partners.length,
    profile,
    radius: Math.max(CORE, ...profile),
  };
};

/** Founders, and who married into a stem without a stem of their own. */
const stemsOf = (snapshot: TreeSnapshot, family: Family): Stem[] => {
  const founders = [...snapshot.persons.keys()].filter(
    (id) => !(family.father.has(id) || family.mother.has(id))
  );
  const marriedIn = new Map<string, string[]>();
  const alone = new Set<string>();
  for (const id of founders) {
    const partner = family.partners.get(id)?.[0];
    if (!family.lineChildren.has(id) && partner !== undefined) {
      alone.add(id);
      const list = marriedIn.get(partner) ?? [];
      list.push(id);
      marriedIn.set(partner, list);
    }
  }
  const seen = new Set<string>();
  const stems: Stem[] = [];
  const starts = [
    ...founders.filter((id) => !alone.has(id)),
    ...founders.filter((id) => alone.has(id)),
  ];
  for (const id of starts) {
    if (!seen.has(id)) {
      stems.push(stemOf(id, family, marriedIn, seen));
    }
  }
  // Whoever is still missing (a loop in the data) gets a fan of their own.
  for (const id of snapshot.persons.keys()) {
    if (!seen.has(id)) {
      stems.push(stemOf(id, family, new Map(), seen));
    }
  }
  return stems;
};

/** No family goes up further than this; deeper is a loop in the data. */
const MAX_DEPTH = 200;

/**
 * The named line a person belongs to: their own, else the line of a
 * parent, through sons and daughters alike (a line is carried on by every
 * descendant of its founder). Where both parents belong to a line, the
 * parent the stems follow wins.
 */
export const lineageFinder = (snapshot: TreeSnapshot, family: Family) => {
  const known = new Map<string, string | null>();
  const find = (id: string, depth: number): string | null => {
    const cached = known.get(id);
    if (cached !== undefined) {
      return cached;
    }
    // Marks the person while their parents are asked, against loops.
    known.set(id, null);
    const own = snapshot.persons.get(id)?.lineage?.trim() || null;
    const first = family.line.get(id);
    const other = [family.father.get(id), family.mother.get(id)].find(
      (parent) => parent !== undefined && parent !== first
    );
    let found = own;
    for (const parent of [first, other]) {
      if (found === null && parent !== undefined && depth < MAX_DEPTH) {
        found = find(parent, depth + 1);
      }
    }
    known.set(id, found);
    return found;
  };
  return (id: string) => find(id, 0);
};

/**
 * The stem a person is born into: up through the father (or the mother,
 * as chosen), without one through the other, to the earliest known
 * person. Who married into a stem keeps the colour of the stem they come
 * from.
 */
export const stemFinder = (family: Family) => {
  const known = new Map<string, string>();
  const find = (id: string, depth: number): string => {
    const cached = known.get(id);
    if (cached !== undefined) {
      return cached;
    }
    const parent = family.line.get(id);
    const found = parent && depth < MAX_DEPTH ? find(parent, depth + 1) : id;
    known.set(id, found);
    return found;
  };
  return (id: string) => find(id, 0);
};

/** The key a person's colour goes by, and whether a fan takes its founder's. */
const keyOf = (
  snapshot: TreeSnapshot,
  family: Family,
  colouring: SunColouring,
  born: Periods | null
): ((id: string, stem: Stem) => string | null) => {
  if (colouring === "origin") {
    const origins = new Map<Stem, string | null>();
    return (_id, stem) => {
      if (!origins.has(stem)) {
        const found =
          [stem.founderId, ...stem.partners]
            .map((id) =>
              placeLabel(snapshot, birthOf(snapshot, id)?.placeId, 1)
            )
            .find(Boolean) ?? null;
        origins.set(stem, found);
      }
      return origins.get(stem) ?? null;
    };
  }
  if (colouring === "stem") {
    const stem = stemFinder(family);
    return (id) => stem(id);
  }
  if (colouring === "lineage") {
    const lineage = lineageFinder(snapshot, family);
    return (id) => lineage(id);
  }
  if (colouring === "surname") {
    return (id) => primaryName(snapshot, id)?.surname?.trim() || null;
  }
  return born ? born.keyOf : () => null;
};

/** A fan placed: where its middle is and how far it is turned. */
interface Placed extends Spot {
  stem: Stem;
  group: number;
}

const AXIS_GAP = 10;
const AXIS_ROOM = 16;
/** Steps between the years named on a time axis; the first that gives no more than `MOST_TICKS`. */
const TICK_STEPS = [1, 2, 5, 10, 25, 50, 100, 200, 500] as const;
const MOST_TICKS = 12;
const LONGEST_TICK = 1000;

/** A time axis under fans laid along time. */
export interface SunAxis {
  y: number;
  from: number;
  to: number;
  ticks: { x: number; year: number }[];
  /** Where the fans without a year stand, named on the axis. */
  undated: number | null;
}

const axisOf = (scale: TimeScale, dx: number, y: number): SunAxis => {
  const span = Math.max(scale.last - scale.first, 1);
  const step =
    TICK_STEPS.find((each) => span / each <= MOST_TICKS) ?? LONGEST_TICK;
  const ticks: SunAxis["ticks"] = [];
  for (
    let year = Math.ceil(scale.first / step) * step;
    year <= scale.last;
    year += step
  ) {
    ticks.push({
      x: scale.start + (year - scale.first) * scale.perYear + dx,
      year,
    });
  }
  // A short span between two steps still names its first year.
  if (ticks.length === 0) {
    ticks.push({ x: scale.start + dx, year: scale.first });
  }
  return {
    from: scale.start + dx,
    ticks,
    to: scale.start + span * scale.perYear + dx,
    undated: scale.undated === null ? null : scale.undated + dx,
    y,
  };
};

/** Most persons of a stem decide the colour of its disc and where it goes. */
const commonest = (keys: (string | null)[]): string | null => {
  const counts = new Map<string, number>();
  for (const key of keys) {
    if (key !== null) {
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  let best: string | null = null;
  let most = 0;
  for (const [key, count] of counts) {
    if (count > most) {
      best = key;
      most = count;
    }
  }
  return best;
};

const LABEL_MIN_PERSONS = 30;
/** Height of the names behind the fans of a group. */
const LABEL_SIZE = 30;
/** Height of an island's name: by how wide the island is. */
const islandNameSize = (width: number): number =>
  Math.min(Math.max(width * 0.07, 7), 24);

/** Years between a parent's birth and a child's, to guess a founder's. */
const GENERATION_YEARS = 30;

/**
 * When a stem began: its founder's birth, else guessed from the first
 * descendant born, a generation for each ring; `null` without any.
 */
const yearOfStem = (snapshot: TreeSnapshot, stem: Stem): number | null => {
  const own = filterYearOfEvent(birthOf(snapshot, stem.founderId));
  if (own !== null) {
    return own;
  }
  let guess: number | null = null;
  for (const field of stem.fields) {
    const year = filterYearOfEvent(birthOf(snapshot, field.personId));
    if (year !== null && !field.married) {
      const back = year - field.depth * GENERATION_YEARS;
      guess = guess === null ? back : Math.min(guess, back);
    }
  }
  return guess;
};

/** The name of a group: its period, its stem, or the key itself. */
const labelIn = (
  found: string,
  born: Periods | null,
  stem: boolean,
  stemName: (founderId: string) => string
): string => {
  if (born) {
    return born.labelOf(found);
  }
  return stem ? stemName(found) : found;
};

/**
 * The places of origin written large behind the fans of each, where enough
 * are born there. Not those a legend names, where one is drawn (`named`): written over the
 * fans as well they only stand in the way of the names.
 */
const originLabels = (
  fans: readonly SunFan[],
  legend: readonly LegendEntry[],
  named: boolean
): SunLabel[] => {
  const inLegend = named ? legendEntries(legend) : [];
  const sums = new Map<number, [number, number, number]>();
  for (const fan of fans) {
    const before = sums.get(fan.group) ?? [0, 0, 0];
    const weight = fan.segments.length + 1;
    sums.set(fan.group, [
      before[0] + fan.x * weight,
      before[1] + fan.y * weight,
      before[2] + weight,
    ]);
  }
  const labels: SunLabel[] = [];
  for (const entry of legend) {
    const [x, y, weight] = sums.get(entry.group) ?? [0, 0, 0];
    if (
      weight >= LABEL_MIN_PERSONS &&
      entry.group !== OTHER &&
      !inLegend.includes(entry)
    ) {
      labels.push({
        group: entry.group,
        name: entry.label,
        size: LABEL_SIZE,
        x: x / weight,
        y: y / weight,
      });
    }
  }
  return labels;
};

/** The fans placed from the drawing's margin, and the drawing's size. */
const onSheet = (
  stems: readonly Stem[],
  groups: readonly number[],
  arranged: { spots: Spot[]; scale: TimeScale | null }
) => {
  const placed: Placed[] = stems.map((stem, index) => ({
    ...(arranged.spots[index] ?? { turn: 0, x: 0, y: 0 }),
    group: groups[index] ?? OTHER,
    stem,
  }));
  const box = boxOf(stems, placed);
  const dx = MARGIN - box.minX;
  const dy = MARGIN - box.minY;
  for (const fan of placed) {
    fan.x += dx;
    fan.y += dy;
  }
  const height = box.maxY - box.minY + 2 * MARGIN;
  const axis = arranged.scale
    ? axisOf(arranged.scale, dx, height - MARGIN + AXIS_GAP)
    : null;
  return {
    axis,
    dx,
    dy,
    height: axis ? height + AXIS_ROOM : height,
    placed,
    width: box.maxX - box.minX + 2 * MARGIN,
  };
};

/** What the arrangements ask of the stems. */
interface ArrangeAsk {
  nameOf: (group: number, width: number) => IslandName | null;
  yearOf: (stem: Stem) => number | null;
}

const arrange = (
  stems: readonly Stem[],
  groups: readonly number[],
  arrangement: Arrangement,
  ask: ArrangeAsk,
  onProgress?: (share: number) => void
): { spots: Spot[]; islands: Island[]; scale: TimeScale | null } => {
  if (arrangement === "rows") {
    return { islands: [], scale: null, spots: inRows(stems) };
  }
  if (arrangement === "islands") {
    return {
      ...inIslands(stems, groups, ask.nameOf, onProgress),
      scale: null,
    };
  }
  if (arrangement === "time") {
    const { spots, scale } = alongTime(
      stems,
      stems.map(ask.yearOf),
      onProgress
    );
    return { islands: [], scale, spots };
  }
  return {
    islands: [],
    scale: null,
    spots: inHeap(
      stems,
      groups.map((group) => (group === OTHER ? null : group)),
      arrangement === "fill",
      onProgress
    ),
  };
};

/** Where each person stands as a child or founder, and in which colour. */
const placesOf = (fans: readonly SunFan[]) => {
  const places = new Map<
    string,
    { at: readonly [number, number]; group: number }
  >();
  for (const fan of fans) {
    places.set(fan.founderId, { at: [fan.x, fan.y], group: fan.group });
    for (const segment of fan.segments) {
      if (!segment.married) {
        places.set(segment.personId, {
          at: segment.centre,
          group: segment.hue,
        });
      }
    }
  }
  return places;
};

/** A line from each parent to the partner their children stand under. */
const bridgesOf = (family: Family, fans: readonly SunFan[]): SunBridge[] => {
  const places = placesOf(fans);
  const bridges: SunBridge[] = [];
  const drawn = new Set<string>();
  for (const [parentId, children] of family.children) {
    const from = places.get(parentId);
    if (!from) {
      continue;
    }
    for (const childId of children) {
      const toId = family.line.get(childId);
      const to = toId === undefined ? undefined : places.get(toId);
      const key = `${parentId}:${toId}`;
      if (toId === undefined || toId === parentId || !to || drawn.has(key)) {
        continue;
      }
      drawn.add(key);
      bridges.push({
        from: from.at,
        fromId: parentId,
        group: from.group,
        to: to.at,
        toId,
      });
    }
  }
  return bridges;
};

/** Who is named with whom: in each other's entries, or by a tie. */
const tiedPairs = (snapshot: TreeSnapshot): [string, string][] => {
  const pairs: [string, string][] = [];
  for (const event of snapshot.events.values()) {
    const people = snapshot.participantsByEvent.get(event.id) ?? [];
    const holders: string[] = [];
    for (const one of people) {
      if (one.role === "principal" && one.personId) {
        holders.push(one.personId);
      }
    }
    if (event.familyId) {
      for (const partner of snapshot.partnersByFamily.get(event.familyId) ??
        []) {
        holders.push(partner.personId);
      }
    }
    for (const one of people) {
      if (one.role !== "principal" && one.personId) {
        for (const holder of holders) {
          pairs.push([holder, one.personId]);
        }
      }
    }
  }
  for (const ties of snapshot.associationsByPerson.values()) {
    for (const tie of ties) {
      pairs.push([tie.personId, tie.associateId]);
    }
  }
  return pairs;
};

/** A line between two persons who stand in different fans and are tied. */
const tiesOf = (snapshot: TreeSnapshot, fans: readonly SunFan[]) => {
  const places = placesOf(fans);
  const fanOf = new Map<string, string>();
  for (const fan of fans) {
    fanOf.set(fan.founderId, fan.founderId);
    for (const segment of fan.segments) {
      fanOf.set(segment.personId, fan.founderId);
    }
  }
  const ties: SunBridge[] = [];
  const drawn = new Set<string>();
  for (const [fromId, toId] of tiedPairs(snapshot)) {
    const from = places.get(fromId);
    const to = places.get(toId);
    const key = [fromId, toId].toSorted().join(":");
    if (
      !from ||
      !to ||
      fanOf.get(fromId) === fanOf.get(toId) ||
      drawn.has(key)
    ) {
      continue;
    }
    drawn.add(key);
    ties.push({ from: from.at, fromId, group: from.group, to: to.at, toId });
  }
  return ties;
};

/** Room kept around a name that no other fan may lie over, in mm. */
const NAME_CLEAR = 0.5;

/** How far out a name set in its field reaches, and over which angles. */
const inkOf = (
  segment: RingSegment,
  widest: number
): { outer: number; from: number; to: number } => {
  const { fontSize, sector } = segment;
  if (!segment.along) {
    return {
      from: sector.from,
      outer:
        Math.hypot(segment.x - sector.cx, segment.y - sector.cy) + widest / 2,
      to: sector.to,
    };
  }
  const off = Math.max(0, ...segment.offsets.map(Math.abs)) * fontSize;
  const ring = (sector.inner + sector.outer) / 2;
  // A name on a whole ring stands at its top, however the fan is turned.
  if (isWholeRing(sector)) {
    return {
      from: sector.from,
      outer: ring + off + fontSize / 2,
      to: sector.to,
    };
  }
  const middle = (sector.from + sector.to) / 2;
  const nearest = Math.max(ring - off - fontSize / 2, 1);
  const half = widest / 2 / nearest;
  return {
    from: Math.max(sector.from, middle - half),
    outer: ring + off + fontSize / 2,
    to: Math.min(sector.to, middle + half),
  };
};

/**
 * How far the names of a fan's fields (set around 0, 0, not turned) reach
 * in each step of its outline, and its middle disc everywhere: along a
 * ring across the angle the name's longest line takes, across a ring over
 * its field.
 */
const namesReach = (
  segments: readonly RingSegment[],
  width: (line: string, bold: boolean) => number
): Float64Array => {
  const reach = new Float64Array(BINS).fill(CORE);
  for (const segment of segments) {
    if (segment.lines.length === 0) {
      continue;
    }
    const { fontSize } = segment;
    const widest =
      Math.max(...segment.lines.map((line) => width(line, segment.strong))) *
      fontSize;
    const { outer, from, to } = inkOf(segment, widest);
    for (const at of binsBetween(from, to)) {
      reach[at] = Math.max(reach[at] ?? 0, outer + NAME_CLEAR);
    }
  }
  return reach;
};

/** What the colours of the fans go by, and whose line the stems follow. */
export interface SunChoice {
  colouring?: SunColouring;
  descent?: Descent;
  /** Periods of birth, for the colouring "born". */
  period?: PosterPeriod;
  /** How the fans are laid on the sheet. */
  arrangement?: Arrangement;
  /** A legend goes with the drawing and names its groups. */
  legend?: boolean;
  /** The tree with whom the user left out, by which the colours go. */
  before?: TreeSnapshot;
}

/** How many persons each colour is for, partners as often as they stand. */
const countKeys = (
  stems: readonly Stem[],
  key: (id: string, stem: Stem) => string | null
): Map<string | null, number> => {
  const counts = new Map<string | null, number>();
  for (const stem of stems) {
    for (const id of [
      stem.founderId,
      ...stem.fields.map((field) => field.personId),
    ]) {
      const found = key(id, stem);
      counts.set(found, (counts.get(found) ?? 0) + 1);
    }
  }
  return counts;
};

/** The same in the tree with whom the user left out. */
const keysBefore = (
  before: TreeSnapshot,
  descent: Descent,
  colouring: SunColouring,
  born: Periods | null
): Map<string | null, number> => {
  const family = familyOf(before, descent);
  return countKeys(
    stemsOf(before, family),
    keyOf(before, family, colouring, born)
  );
};

export const layoutSun = (
  snapshot: TreeSnapshot,
  personId: string,
  words: SunWords,
  {
    arrangement = "fill",
    before,
    colouring = "origin",
    descent = "father",
    legend: named = false,
    period = "auto",
  }: SunChoice = {},
  onProgress?: (share: number) => void
): SunLayout => {
  const family = familyOf(snapshot, descent);
  const ancestors = ancestorsOf(family, personId);
  const names = namesOf(snapshot, words);
  const stems = stemsOf(snapshot, family);
  const born =
    colouring === "born" ? periodsOf(snapshot, period, words.century) : null;
  const key = keyOf(snapshot, family, colouring, born);
  const counts = countKeys(stems, key);
  const stemKeys = new Map<Stem, string | null>();
  for (const stem of stems) {
    const own = [stem.founderId, ...stem.fields.map((field) => field.personId)];
    stemKeys.set(
      stem,
      colouring === "lineage"
        ? commonest(own.map((id) => key(id, stem)))
        : key(stem.founderId, stem)
    );
  }
  const groups = groupsOf(
    counts,
    colouring === "born" ? inTimeOrder : undefined,
    before ? keysBefore(before, descent, colouring, born) : counts
  );
  const groupOfKey = (found: string | null): number =>
    found === null ? OTHER : (groups.get(found) ?? OTHER);
  const stemGroups = stems.map((stem) =>
    groupOfKey(stemKeys.get(stem) ?? null)
  );
  const labelOf = (found: string): string =>
    labelIn(found, born, colouring === "stem", (id) =>
      words.stem(names.full(id))
    );
  const groupLabels = new Map<number, string>();
  for (const [found, group] of groups) {
    groupLabels.set(group, labelOf(found));
  }
  groupLabels.set(OTHER, words.unknown);
  const segmentOf = (stem: Stem, field: Field, at: Spot): RingSegment => {
    const surname = names.surname(stem.founderId);
    const bold = ancestors.has(field.personId);
    return ringSegment(
      {
        depth: field.depth,
        from: at.turn + field.from * 2 * Math.PI,
        hue: groupOfKey(key(field.personId, stem)),
        married: field.married,
        measure: (line) => words.width(line, bold),
        personId: field.personId,
        strong: bold,
        text: field.married
          ? names.full(field.personId)
          : names.without(field.personId, surname),
        to: at.turn + field.to * 2 * Math.PI,
        years: "",
      },
      at.x,
      at.y
    );
  };
  for (const stem of stems) {
    stem.names = namesReach(
      stem.fields.map((field) => segmentOf(stem, field, AT_MIDDLE)),
      (line, bold) => words.width(line, bold)
    );
    crownStem(stem, names.wholeSurname(stem.founderId), words.width);
  }
  const heaped = arrangement === "fill" || arrangement === "round";
  const arranged = arrange(
    stems,
    stemGroups,
    arrangement,
    {
      nameOf: (group, width) => {
        const name = groupLabels.get(group);
        if (!name || colouring === "stem") {
          return null;
        }
        const size = islandNameSize(width);
        return {
          height: size,
          name,
          size,
          width: words.width(name, true) * size,
        };
      },
      yearOf: (stem) => yearOfStem(snapshot, stem),
    },
    onProgress
  );
  const { placed, width, height, axis, dx, dy } = onSheet(
    stems,
    stemGroups,
    arranged
  );

  const nameSizes: number[] = [];
  let shown = 0;
  const fans: SunFan[] = placed.map((fan) => {
    const segments = fan.stem.fields.map((field) => {
      const segment = segmentOf(fan.stem, field, fan);
      // Only the names that are drawn count for the paper advice.
      if (segment.lines.length > 0) {
        nameSizes.push(segment.fontSize);
      }
      return segment;
    });
    const lines = twoLines(names.full(fan.stem.founderId));
    const [partner] = fan.stem.partners;
    const partnerName = partner
      ? (names.full(partner).split(" ")[0] ?? null)
      : null;
    const widest = Math.max(
      ...lines.map((line) => words.width(line, true)),
      partnerName ? words.width(`∞ ${partnerName}`) : 0
    );
    const fontSize = Math.min((2 * CORE * 0.85) / widest, MOST_FOUNDER_FONT);
    nameSizes.push(fontSize);
    shown += fan.stem.persons;
    return {
      ancestor: ancestors.has(fan.stem.founderId),
      ...(fan.stem.crown
        ? {
            crown: {
              ...fan.stem.crown,
              angle: fan.stem.crown.angle + fan.turn,
            },
          }
        : {}),
      depth: fan.stem.depth,
      founder: { fontSize, lines, partner: partnerName },
      founderId: fan.stem.founderId,
      group: fan.group,
      partnerIds: fan.stem.partners,
      segments,
      x: fan.x,
      y: fan.y,
    };
  });

  const bridges = bridgesOf(family, fans);
  const ties = tiesOf(snapshot, fans);

  const legend: LegendEntry[] = [...groups.entries()]
    .toSorted((a, b) => a[1] - b[1])
    .map(([found, group]) => ({
      group,
      label: labelOf(found),
      persons: counts.get(found) ?? 0,
    }));
  const unknown = counts.get(null) ?? 0;
  if (unknown > 0) {
    legend.push({ group: OTHER, label: words.unknown, persons: unknown });
  }
  const labels: SunLabel[] = arranged.islands.map((island) => ({
    group: island.group,
    name: island.name,
    size: island.size,
    x: island.x + dx,
    y: island.y + dy,
  }));
  if (colouring === "origin" && heaped) {
    labels.push(...originLabels(fans, legend, named));
  }
  return {
    axis,
    bridges,
    fans,
    height,
    labels,
    legend,
    nameSizes: nameSizes.toSorted((a, b) => a - b),
    shown,
    ties,
    width,
  };
};
