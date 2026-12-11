import { birthOf, placeLabel, primaryName } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import { yearOfEvent } from "../../lib/event-year";
import { groupsOf, OTHER } from "./colours";
import type { LegendEntry } from "./colours";
import type { Measure } from "./metrics";
import {
  ancestorsOf,
  CORE,
  familyOf,
  fieldsBelow,
  namesOf,
  point,
  radii,
  ringSegment,
  twoLines,
} from "./rings";
import type { Descent, Family, Field, RingSegment } from "./rings";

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

/** Overlap two fans may have, and the raster that tests it. */
const OVERLAP = 6;
const CELL = 4;
const BINS = 72;
const TURNS = 8;
const MARGIN = 20;
const MOST_FOUNDER_FONT = 5;

/** What the colours of the fans stand for. */
export type SunColouring =
  | "origin"
  | "stem"
  | "lineage"
  | "surname"
  | "century";
export const SUN_COLOURINGS: readonly SunColouring[] = [
  "origin",
  "stem",
  "lineage",
  "surname",
  "century",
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
  group: number;
  x: number;
  y: number;
  persons: number;
}

export interface SunLayout {
  fans: SunFan[];
  bridges: SunBridge[];
  /** Names written large behind the fans of a group (places of origin). */
  labels: SunLabel[];
  legend: LegendEntry[];
  width: number;
  height: number;
  shown: number;
  /** Height of every name at scale 1, smallest first. */
  nameSizes: number[];
}

/** Words the layout cannot know itself. */
export interface SunWords {
  unnamed: string;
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
}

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
    seen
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

const YEARS_PER_CENTURY = 100;
/** No family goes up further than this; deeper is a loop in the data. */
const MAX_DEPTH = 200;
const birthYear = (snapshot: TreeSnapshot, id: string): number | null =>
  yearOfEvent(birthOf(snapshot, id));

/** The century a year falls in: 1900 in the 19th, 1901 in the 20th. */
export const centuryOf = (year: number): number =>
  Math.floor((year - 1) / YEARS_PER_CENTURY) + 1;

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
  colouring: SunColouring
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
  return (id) => {
    const year = birthYear(snapshot, id);
    return year === null ? null : String(centuryOf(year));
  };
};

/** Cells a fan covers, turned by `turn`, relative to its middle cell. */
interface Cells {
  xs: Int32Array;
  ys: Int32Array;
}

const footprint = (stem: Stem, turn: number): Cells => {
  const reach = Math.ceil(stem.radius / CELL) + 1;
  const xs: number[] = [];
  const ys: number[] = [];
  for (let dy = -reach; dy <= reach; dy += 1) {
    for (let dx = -reach; dx <= reach; dx += 1) {
      const distance = Math.hypot(dx, dy) * CELL;
      const angle =
        (((Math.atan2(dy, dx) - turn) % (2 * Math.PI)) + 2 * Math.PI) %
        (2 * Math.PI);
      const bin = Math.floor((angle / (2 * Math.PI)) * BINS) % BINS;
      const edge = Math.max((stem.profile[bin] ?? 0) - OVERLAP / 2, CORE + 1);
      if (distance < edge) {
        xs.push(dx);
        ys.push(dy);
      }
    }
  }
  // Mixed, so that a test meets a taken cell early.
  const order = xs.map((_, index) => index);
  for (let index = order.length - 1; index > 0; index -= 1) {
    const other = (index * 7919) % (index + 1);
    const kept = order[index] ?? 0;
    order[index] = order[other] ?? 0;
    order[other] = kept;
  }
  return {
    xs: Int32Array.from(order, (index) => xs[index] ?? 0),
    ys: Int32Array.from(order, (index) => ys[index] ?? 0),
  };
};

interface Placed {
  stem: Stem;
  x: number;
  y: number;
  turn: number;
  group: number;
}

/** Places the fans on a raster, largest first, nearest the middle and their group. */
const pack = (
  stems: Stem[],
  groupOf: (stem: Stem) => number,
  onProgress?: (share: number) => void
): Placed[] => {
  const area = stems.reduce(
    (sum, stem) => sum + (stem.radius + CELL) ** 2 * 4,
    0
  );
  const size = Math.ceil((Math.sqrt(area) * 1.6) / CELL) + 20;
  const grid = new Uint8Array(size * size);
  const middle = Math.floor(size / 2);
  const sums = new Map<number, [number, number, number]>();
  const placed: Placed[] = [];
  const order = stems.toSorted((a, b) => b.fields.length - a.fields.length);
  // Large fans take longest to place: the share goes by their area.
  const total = order.reduce((sum, stem) => sum + stem.radius ** 2, 0);
  let done = 0;
  for (const stem of order) {
    onProgress?.(total > 0 ? done / total : 0);
    done += stem.radius ** 2;
    const group = groupOf(stem);
    const shapes = Array.from({ length: TURNS }, (_, index) => {
      const turn = (index / TURNS) * 2 * Math.PI;
      return { cells: footprint(stem, turn), turn };
    });
    const sum = group === OTHER ? undefined : sums.get(group);
    const toward = (axis: 0 | 1) =>
      sum
        ? Math.round(
            (middle + (0.8 * sum[axis]) / sum[2] / CELL + 0.8 * middle) / 1.8
          )
        : middle;
    const prefer = [toward(0), toward(1)] as const;
    const reach = Math.ceil(stem.radius / CELL) + 1;
    const fits = (cx: number, cy: number, cells: Cells): boolean => {
      if (
        cx - reach < 0 ||
        cy - reach < 0 ||
        cx + reach >= size ||
        cy + reach >= size
      ) {
        return false;
      }
      const { xs, ys } = cells;
      for (let index = 0; index < xs.length; index += 1) {
        if (grid[(cy + (ys[index] ?? 0)) * size + cx + (xs[index] ?? 0)]) {
          return false;
        }
      }
      return true;
    };
    let found: {
      cx: number;
      cy: number;
      turn: number;
      cells: Cells;
    } | null = null;
    for (let ring = 0; ring < size && !found; ring += 1) {
      const steps = Math.max(1, Math.round(2 * Math.PI * ring));
      for (let step = 0; step < steps && !found; step += 1) {
        const angle = (step / steps) * 2 * Math.PI;
        const cx = prefer[0] + Math.round(ring * Math.cos(angle));
        const cy = prefer[1] + Math.round(ring * Math.sin(angle));
        for (const shape of shapes) {
          if (fits(cx, cy, shape.cells)) {
            found = { cells: shape.cells, cx, cy, turn: shape.turn };
            break;
          }
        }
      }
    }
    const spot = found ?? {
      cells: { xs: new Int32Array(), ys: new Int32Array() },
      cx: middle,
      cy: middle,
      turn: 0,
    };
    const { xs, ys } = spot.cells;
    for (let index = 0; index < xs.length; index += 1) {
      grid[(spot.cy + (ys[index] ?? 0)) * size + spot.cx + (xs[index] ?? 0)] =
        1;
    }
    const x = (spot.cx - middle) * CELL;
    const y = (spot.cy - middle) * CELL;
    placed.push({ group, stem, turn: spot.turn, x, y });
    const weight = stem.persons;
    const before = sums.get(group) ?? [0, 0, 0];
    sums.set(group, [
      before[0] + x * weight,
      before[1] + y * weight,
      before[2] + weight,
    ]);
  }
  return placed;
};

/** Moves the fans so that the drawing starts at (MARGIN, MARGIN). */
const normalise = (placed: Placed[]): { width: number; height: number } => {
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const fan of placed) {
    for (let bin = 0; bin < BINS; bin += 1) {
      const reach = Math.max(fan.stem.profile[bin] ?? CORE, CORE);
      for (const share of [bin / BINS, (bin + 1) / BINS]) {
        const [x, y] = point(
          fan.x,
          fan.y,
          reach,
          fan.turn + share * 2 * Math.PI
        );
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
    }
  }
  for (const fan of placed) {
    fan.x += MARGIN - minX;
    fan.y += MARGIN - minY;
  }
  return {
    height: maxY - minY + 2 * MARGIN,
    width: maxX - minX + 2 * MARGIN,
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

export const layoutSun = (
  snapshot: TreeSnapshot,
  personId: string,
  words: SunWords,
  colouring: SunColouring = "origin",
  descent: Descent = "father",
  onProgress?: (share: number) => void
): SunLayout => {
  const family = familyOf(snapshot, descent);
  const ancestors = ancestorsOf(family, personId);
  const names = namesOf(snapshot, words.unnamed);
  const stems = stemsOf(snapshot, family);
  const key = keyOf(snapshot, family, colouring);
  const counts = new Map<string | null, number>();
  const stemKeys = new Map<Stem, string | null>();
  for (const stem of stems) {
    const own = [stem.founderId, ...stem.fields.map((field) => field.personId)];
    for (const id of own) {
      const found = key(id, stem);
      counts.set(found, (counts.get(found) ?? 0) + 1);
    }
    stemKeys.set(
      stem,
      colouring === "lineage"
        ? commonest(own.map((id) => key(id, stem)))
        : key(stem.founderId, stem)
    );
  }
  const groups = groupsOf(
    counts,
    colouring === "century" ? (a, b) => Number(a) - Number(b) : undefined
  );
  const groupOfKey = (found: string | null): number =>
    found === null ? OTHER : (groups.get(found) ?? OTHER);
  const placed = pack(
    stems,
    (stem) => groupOfKey(stemKeys.get(stem) ?? null),
    onProgress
  );
  const { width, height } = normalise(placed);

  const nameSizes: number[] = [];
  let shown = 0;
  const fans: SunFan[] = placed.map((fan) => {
    const surname = names.surname(fan.stem.founderId);
    const segments = fan.stem.fields.map((field) => {
      const bold = ancestors.has(field.personId);
      const text = field.married
        ? names.full(field.personId)
        : names.without(field.personId, surname);
      const segment = ringSegment(
        {
          depth: field.depth,
          from: fan.turn + field.from * 2 * Math.PI,
          hue: groupOfKey(key(field.personId, fan.stem)),
          married: field.married,
          personId: field.personId,
          strong: ancestors.has(field.personId),
          text,
          to: fan.turn + field.to * 2 * Math.PI,
          measure: (line) => words.width(line, bold),
          years: "",
        },
        fan.x,
        fan.y
      );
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

  const labelOf = (found: string): string => {
    if (colouring === "century") {
      return words.century(Number(found));
    }
    return colouring === "stem" ? words.stem(names.full(found)) : found;
  };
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
  const labels: SunLabel[] = [];
  if (colouring === "origin") {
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
    for (const entry of legend) {
      const [x, y, weight] = sums.get(entry.group) ?? [0, 0, 0];
      if (weight >= LABEL_MIN_PERSONS && entry.group !== OTHER) {
        labels.push({
          group: entry.group,
          name: entry.label,
          persons: weight,
          x: x / weight,
          y: y / weight,
        });
      }
    }
  }
  return {
    bridges,
    fans,
    height,
    labels,
    legend,
    nameSizes: nameSizes.toSorted((a, b) => a - b),
    shown,
    width,
  };
};
