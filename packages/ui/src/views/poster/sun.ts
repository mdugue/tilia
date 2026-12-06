import {
  birthOf,
  displayName,
  formatName,
  parentsOf,
  placeLabel,
  primaryName,
} from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

/**
 * Everyone as sun fans: every line (a person without parents in the tree
 * and the descendants that carry on through them, father before mother)
 * becomes a fan of its own, the founder in the middle and one ring per
 * generation, each field as wide as the descendants it leads to. The fans
 * are then pushed together like stones, the largest first, each one as
 * near the middle and the fans of its place of origin as it fits; they may
 * overlap by a few millimetres, and a paper-coloured edge cuts the upper
 * one cleanly off the lower. All in millimetres at scale 1.
 */

/** Radius of the founder's disc and width of a ring. */
const CORE = 13;
const RING = 19;
/** Overlap two fans may have, and the raster that tests it. */
const OVERLAP = 6;
const CELL = 4;
const BINS = 72;
const TURNS = 8;
const MARGIN = 20;
const MAX_FONT = 4;
const MIN_FONT = 1;
/** Width of an average letter, in font heights. */
const LETTER = 0.5;
/** How many places of origin get a colour of their own. */
const ORIGIN_COLOURS = 8;

export interface SunSegment {
  personId: string;
  /** Married into the line: drawn beside the partner, paler. */
  married: boolean;
  /** An ancestor of the person the poster is made for. */
  ancestor: boolean;
  path: string;
  /** Name as printed, null when there is no room for it. */
  text: string | null;
  fontSize: number;
  x: number;
  y: number;
  rotate: number;
  anchor: "start" | "middle" | "end";
  depth: number;
}

export interface SunFan {
  founderId: string;
  /** Index into `origins`. */
  origin: number;
  x: number;
  y: number;
  segments: SunSegment[];
  /** The founder's name in lines, and the partner's first name. */
  founder: { lines: string[]; partner: string | null; fontSize: number };
  ancestor: boolean;
}

export interface SunOrigin {
  /** Place name, or null for "elsewhere" and "unknown". */
  name: string | null;
  x: number;
  y: number;
  persons: number;
}

export interface SunLayout {
  fans: SunFan[];
  origins: SunOrigin[];
  width: number;
  height: number;
  shown: number;
  /** Height of every name at scale 1, smallest first. */
  nameSizes: number[];
}

interface Family {
  father: Map<string, string>;
  mother: Map<string, string>;
  partners: Map<string, string[]>;
  children: Map<string, string[]>;
}

const birthKey = (snapshot: TreeSnapshot, id: string): number =>
  birthOf(snapshot, id)?.dateSortMin ?? Number.MAX_SAFE_INTEGER;

const familyOf = (snapshot: TreeSnapshot): Family => {
  const father = new Map<string, string>();
  const mother = new Map<string, string>();
  const partners = new Map<string, string[]>();
  const children = new Map<string, string[]>();
  for (const id of snapshot.persons.keys()) {
    for (const link of parentsOf(snapshot, id)) {
      if (link.relation !== "biological" && link.relation !== "unknown") {
        continue;
      }
      const sex = snapshot.persons.get(link.parentId)?.sex;
      const target = sex === "F" ? mother : father;
      if (!target.has(id)) {
        target.set(id, link.parentId);
      }
    }
    const own: string[] = [];
    for (const familyId of snapshot.familiesByPartner.get(id) ?? []) {
      for (const partner of snapshot.partnersByFamily.get(familyId) ?? []) {
        if (partner.personId !== id && !own.includes(partner.personId)) {
          own.push(partner.personId);
        }
      }
    }
    partners.set(id, own);
  }
  for (const id of snapshot.persons.keys()) {
    const parent = father.get(id) ?? mother.get(id);
    if (parent) {
      const list = children.get(parent) ?? [];
      list.push(id);
      children.set(parent, list);
    }
  }
  for (const [parent, list] of children) {
    children.set(
      parent,
      list.toSorted((a, b) => birthKey(snapshot, a) - birthKey(snapshot, b))
    );
  }
  return { children, father, mother, partners };
};

const ancestorsOf = (family: Family, personId: string): Set<string> => {
  const found = new Set<string>();
  const queue = [personId];
  for (let id = queue.pop(); id !== undefined; id = queue.pop()) {
    if (found.has(id)) {
      continue;
    }
    found.add(id);
    for (const parent of [family.father.get(id), family.mother.get(id)]) {
      if (parent) {
        queue.push(parent);
      }
    }
  }
  return found;
};

/** A field of a fan before it is placed: angles as shares of the circle. */
interface Field {
  personId: string;
  depth: number;
  from: number;
  to: number;
  married: boolean;
}

interface Line {
  founderId: string;
  fields: Field[];
  partners: string[];
  persons: number;
  profile: Float64Array;
  radius: number;
}

const radii = (depth: number): [number, number] =>
  depth === 0 ? [0, CORE] : [CORE + (depth - 1) * RING, CORE + depth * RING];

/** The fields of one line; persons married in take a slot beside their partner. */
const lineOf = (
  founderId: string,
  family: Family,
  marriedIn: Map<string, string[]>,
  seen: Set<string>
): Line => {
  const fields: Field[] = [];
  let slots = 0;
  const visit = (id: string, depth: number): void => {
    seen.add(id);
    const start = slots;
    const kids = (family.children.get(id) ?? []).filter(
      (kid) => !seen.has(kid)
    );
    if (kids.length === 0) {
      slots += 1;
    }
    for (const kid of kids) {
      visit(kid, depth + 1);
    }
    const own = { depth, from: start, married: false, personId: id, to: slots };
    fields.push(own);
    if (depth === 0) {
      return;
    }
    for (const partner of marriedIn.get(id) ?? []) {
      seen.add(partner);
      fields.push({
        depth,
        from: slots,
        married: true,
        personId: partner,
        to: slots + 1,
      });
      slots += 1;
    }
  };
  visit(founderId, 0);
  const total = Math.max(1, slots);
  const profile = new Float64Array(BINS);
  for (const field of fields) {
    field.from /= total;
    field.to /= total;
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
    fields,
    founderId,
    partners,
    persons: fields.length + partners.length,
    profile,
    radius: Math.max(...profile),
  };
};

/** Founders, and who married into a line without a line of their own. */
const linesOf = (snapshot: TreeSnapshot, family: Family): Line[] => {
  const founders = [...snapshot.persons.keys()].filter(
    (id) => !(family.father.has(id) || family.mother.has(id))
  );
  const marriedIn = new Map<string, string[]>();
  const alone = new Set<string>();
  for (const id of founders) {
    const partner = family.partners.get(id)?.[0];
    if (!family.children.has(id) && partner !== undefined) {
      alone.add(id);
      const list = marriedIn.get(partner) ?? [];
      list.push(id);
      marriedIn.set(partner, list);
    }
  }
  const seen = new Set<string>();
  const lines: Line[] = [];
  const starts = [
    ...founders.filter((id) => !alone.has(id)),
    ...founders.filter((id) => alone.has(id)),
  ];
  for (const id of starts) {
    if (!seen.has(id)) {
      lines.push(lineOf(id, family, marriedIn, seen));
    }
  }
  // Whoever is still missing (a loop in the data) gets a fan of their own.
  for (const id of snapshot.persons.keys()) {
    if (!seen.has(id)) {
      lines.push(lineOf(id, family, new Map(), seen));
    }
  }
  return lines;
};

const originOf = (snapshot: TreeSnapshot, line: Line): string | null => {
  for (const id of [line.founderId, ...line.partners]) {
    const name = placeLabel(snapshot, birthOf(snapshot, id)?.placeId, 1);
    if (name) {
      return name;
    }
  }
  return null;
};

/** Cells a fan covers, turned by `turn`, relative to its middle cell. */
interface Cells {
  xs: Int32Array;
  ys: Int32Array;
}

const footprint = (line: Line, turn: number): Cells => {
  const reach = Math.ceil(line.radius / CELL) + 1;
  const xs: number[] = [];
  const ys: number[] = [];
  for (let dy = -reach; dy <= reach; dy += 1) {
    for (let dx = -reach; dx <= reach; dx += 1) {
      const distance = Math.hypot(dx, dy) * CELL;
      const angle =
        (((Math.atan2(dy, dx) - turn) % (2 * Math.PI)) + 2 * Math.PI) %
        (2 * Math.PI);
      const bin = Math.floor((angle / (2 * Math.PI)) * BINS) % BINS;
      const edge = Math.max((line.profile[bin] ?? 0) - OVERLAP / 2, CORE + 1);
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
  line: Line;
  x: number;
  y: number;
  turn: number;
  origin: number;
}

/** Places the fans on a raster, largest first, nearest the middle and their kin. */
const pack = (lines: Line[], originIndex: (line: Line) => number): Placed[] => {
  const area = lines.reduce(
    (sum, line) => sum + (line.radius + CELL) ** 2 * 4,
    0
  );
  const size = Math.ceil((Math.sqrt(area) * 1.6) / CELL) + 20;
  const grid = new Uint8Array(size * size);
  const middle = Math.floor(size / 2);
  const sums = new Map<number, [number, number, number]>();
  const placed: Placed[] = [];
  const order = lines.toSorted((a, b) => b.fields.length - a.fields.length);
  for (const line of order) {
    const origin = originIndex(line);
    const shapes = Array.from({ length: TURNS }, (_, index) => {
      const turn = (index / TURNS) * 2 * Math.PI;
      return { cells: footprint(line, turn), turn };
    });
    const sum = sums.get(origin);
    const prefer = sum
      ? [
          Math.round(
            (middle + (0.8 * sum[0]) / sum[2] / CELL + 0.8 * middle) / 1.8
          ),
          Math.round(
            (middle + (0.8 * sum[1]) / sum[2] / CELL + 0.8 * middle) / 1.8
          ),
        ]
      : [middle, middle];
    const reach = Math.ceil(line.radius / CELL) + 1;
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
        const cx = (prefer[0] ?? middle) + Math.round(ring * Math.cos(angle));
        const cy = (prefer[1] ?? middle) + Math.round(ring * Math.sin(angle));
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
    placed.push({ line, origin, turn: spot.turn, x, y });
    const weight = line.persons;
    const before = sums.get(origin) ?? [0, 0, 0];
    sums.set(origin, [
      before[0] + x * weight,
      before[1] + y * weight,
      before[2] + weight,
    ]);
  }
  return placed;
};

const point = (
  cx: number,
  cy: number,
  radius: number,
  angle: number
): [number, number] => [
  cx + radius * Math.cos(angle),
  cy + radius * Math.sin(angle),
];

const round = (value: number): string => value.toFixed(2);

const sectorPath = (
  cx: number,
  cy: number,
  inner: number,
  outer: number,
  from: number,
  to: number
): string => {
  if (to - from >= 2 * Math.PI - 1e-6) {
    const ring = `M${round(cx + outer)},${round(cy)}a${round(outer)},${round(outer)} 0 1 0 ${round(-2 * outer)},0a${round(outer)},${round(outer)} 0 1 0 ${round(2 * outer)},0Z`;
    return inner > 0
      ? `${ring}M${round(cx + inner)},${round(cy)}a${round(inner)},${round(inner)} 0 1 1 ${round(-2 * inner)},0a${round(inner)},${round(inner)} 0 1 1 ${round(2 * inner)},0Z`
      : ring;
  }
  const large = to - from > Math.PI ? 1 : 0;
  const [ax, ay] = point(cx, cy, outer, from);
  const [bx, by] = point(cx, cy, outer, to);
  const [px, py] = point(cx, cy, inner, to);
  const [qx, qy] = point(cx, cy, inner, from);
  return `M${round(ax)},${round(ay)}A${round(outer)},${round(outer)} 0 ${large} 1 ${round(bx)},${round(by)}L${round(px)},${round(py)}A${round(inner)},${round(inner)} 0 ${large} 0 ${round(qx)},${round(qy)}Z`;
};

const degrees = (angle: number): number => (angle * 180) / Math.PI;
/** Turns a text so that it never stands on its head. */
const upright = (deg: number): [number, boolean] => {
  const turned = ((deg % 360) + 360) % 360;
  return turned > 90 && turned < 270 ? [deg + 180, true] : [deg, false];
};

interface Names {
  full: (id: string) => string;
  /** The name without the surname of the line, when it is that surname. */
  inLine: (id: string, surname: string) => string;
  surname: (id: string) => string;
}

const namesOf = (snapshot: TreeSnapshot, unnamed: string): Names => ({
  full: (id) => displayName(snapshot, id) || unnamed,
  inLine: (id, surname) => {
    const name = primaryName(snapshot, id);
    const full = formatName(name) || unnamed;
    if (!(name && surname) || name.surname?.trim() !== surname) {
      return full;
    }
    const given = formatName({ ...name, surname: null, surnamePrefix: null });
    return given || full;
  },
  surname: (id) => primaryName(snapshot, id)?.surname?.trim() ?? "",
});

/** The founder's name in two lines when it has more than one word. */
const founderLines = (name: string): string[] => {
  const words = name.split(" ");
  return words.length > 1
    ? [words.slice(0, -1).join(" "), words.at(-1) ?? ""]
    : [name];
};

const segmentOf = (
  field: Field,
  fan: Placed,
  text: string,
  ancestor: boolean
): SunSegment => {
  const [inner, outer] = radii(field.depth);
  const from = fan.turn + field.from * 2 * Math.PI;
  const to = fan.turn + field.to * 2 * Math.PI;
  const span = to - from;
  const middle = (inner + outer) / 2;
  const letters = Math.max(1, text.length);
  const across = Math.min(
    span * (inner + 2) * 0.85,
    (outer - inner - 2) / (LETTER * letters)
  );
  const along = Math.min(
    (outer - inner) * 0.7,
    (span * middle * 0.92) / (LETTER * letters)
  );
  const fontSize = Math.min(Math.max(across, along), MAX_FONT);
  const angle = (from + to) / 2;
  const base = {
    ancestor,
    depth: field.depth,
    fontSize,
    married: field.married,
    path: sectorPath(fan.x, fan.y, inner, outer, from, to),
    personId: field.personId,
    text: fontSize >= MIN_FONT ? text : null,
  };
  if (across >= along) {
    const [x, y] = point(fan.x, fan.y, inner + 1, angle);
    const [rotate, flipped] = upright(degrees(angle));
    return { ...base, anchor: flipped ? "end" : "start", rotate, x, y };
  }
  const [x, y] = point(fan.x, fan.y, middle, angle);
  return {
    ...base,
    anchor: "middle",
    rotate: upright(degrees(angle) + 90)[0],
    x,
    y,
  };
};

export const layoutSun = (
  snapshot: TreeSnapshot,
  personId: string,
  unnamed: string
): SunLayout => {
  const family = familyOf(snapshot);
  const ancestors = ancestorsOf(family, personId);
  const names = namesOf(snapshot, unnamed);
  const lines = linesOf(snapshot, family);
  const counts = new Map<string | null, number>();
  const originNames = new Map<Line, string | null>();
  for (const line of lines) {
    const name = originOf(snapshot, line);
    originNames.set(line, name);
    counts.set(name, (counts.get(name) ?? 0) + line.persons);
  }
  const named = [...counts.entries()]
    .filter((entry): entry is [string, number] => entry[0] !== null)
    .toSorted((a, b) => b[1] - a[1])
    .slice(0, ORIGIN_COLOURS)
    .map(([name]) => name);
  const originIndex = (line: Line): number => {
    const index = named.indexOf(originNames.get(line) ?? "");
    return index === -1 ? named.length : index;
  };
  const placed = pack(lines, originIndex);
  // Moves everything so that the drawing starts at (0, 0).
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const fan of placed) {
    for (let bin = 0; bin < BINS; bin += 1) {
      const reach = fan.line.profile[bin] ?? CORE;
      for (const share of [bin / BINS, (bin + 1) / BINS]) {
        const [x, y] = point(
          fan.x,
          fan.y,
          Math.max(reach, CORE),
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

  const nameSizes: number[] = [];
  let shown = 0;
  const fans: SunFan[] = placed.map((fan) => {
    const surname = names.surname(fan.line.founderId);
    const segments: SunSegment[] = [];
    for (const field of fan.line.fields) {
      if (field.depth === 0) {
        continue;
      }
      const text = field.married
        ? names.full(field.personId)
        : names.inLine(field.personId, surname);
      const segment = segmentOf(
        field,
        fan,
        text,
        ancestors.has(field.personId)
      );
      nameSizes.push(segment.fontSize);
      segments.push(segment);
    }
    const lines_ = founderLines(names.full(fan.line.founderId));
    const [partner] = fan.line.partners;
    const partnerName = partner
      ? (names.full(partner).split(" ")[0] ?? null)
      : null;
    const longest = Math.max(
      ...lines_.map((line) => line.length),
      (partnerName?.length ?? 0) + 2
    );
    const fontSize = Math.min((2 * CORE * 0.85) / (LETTER * longest), 5);
    nameSizes.push(fontSize);
    shown += fan.line.persons;
    return {
      ancestor: ancestors.has(fan.line.founderId),
      founder: { fontSize, lines: lines_, partner: partnerName },
      founderId: fan.line.founderId,
      origin: fan.origin,
      segments,
      x: fan.x,
      y: fan.y,
    };
  });

  const sums = new Map<number, [number, number, number]>();
  for (const fan of fans) {
    const before = sums.get(fan.origin) ?? [0, 0, 0];
    const weight = fan.segments.length + 1;
    sums.set(fan.origin, [
      before[0] + fan.x * weight,
      before[1] + fan.y * weight,
      before[2] + weight,
    ]);
  }
  const origins: SunOrigin[] = [...named, null].map((name, index) => {
    const [x, y, weight] = sums.get(index) ?? [0, 0, 0];
    return {
      name,
      persons: weight,
      x: weight ? x / weight : 0,
      y: weight ? y / weight : 0,
    };
  });
  return {
    fans,
    height: maxY - minY + 2 * MARGIN,
    nameSizes: nameSizes.toSorted((a, b) => a - b),
    origins,
    shown,
    width: maxX - minX + 2 * MARGIN,
  };
};
