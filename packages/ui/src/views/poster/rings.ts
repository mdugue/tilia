import {
  birthOf,
  displayName,
  formatName,
  isBiological,
  parentsOf,
  primaryName,
  shownForm,
} from "@urahn/core";
import type { NameStyle, PersonName, Sex, TreeSnapshot } from "@urahn/core";

import { narrowestSplit } from "./metrics";

/**
 * What the round posters share (a fan around one person and the fans of
 * every line): who belongs to whom, fields in rings and how a name fits a
 * field. All in millimetres at scale 1.
 */

/** Radius of the middle disc and width of a ring. */
export const CORE = 13;
export const RING = 19;
/** A name is never thought narrower than this, in font heights. */
const MIN_WIDTH = 0.5;
const MAX_FONT = 4;
const MIN_FONT = 1;

/** Before a partner's name: "∞ ", or numbered where there are several. */
export const partnerMark = (index: number, count: number): string =>
  count > 1 ? `∞${index + 1} ` : "∞ ";

/** Who married the person a disc is about, named in it: "∞ Anna". */
export interface DiscPartner {
  personId: string;
  text: string;
}

export const discPartners = (
  personIds: readonly string[],
  nameOf: (personId: string) => string
): DiscPartner[] =>
  personIds.map((personId, index) => ({
    personId,
    text: `${partnerMark(index, personIds.length)}${nameOf(personId)}`,
  }));

/** From one line of the text in a disc to the next, in font heights. */
export const DISC_LINE = 1.15;
/** Lines away from the middle of a disc come this close to its edge. */
const DISC_EDGE = 0.95;

/**
 * The font at which the lines of a disc fit it, their widths given in font
 * heights: none wider than `share` of the disc, and of many lines none out
 * over the edge at the top.
 */
export const discFont = (
  widths: readonly number[],
  radius: number,
  share: number
): number => {
  const middle = (widths.length - 1) / 2;
  const reach = widths.map((width, index) =>
    Math.hypot(width / 2, (index - middle) * DISC_LINE)
  );
  return Math.min(
    (2 * radius * share) / Math.max(...widths),
    (radius * DISC_EDGE) / Math.max(...reach)
  );
};

/**
 * Whose line a child carries on: the father's (else the mother's), the
 * other way round, or (on the timeline only) both alike: then a child
 * stands between its parents and takes the colour halfway between theirs.
 * Where one line is needed, "both" goes the father's way.
 */
export type Descent = "father" | "mother" | "both";
export const DESCENTS: readonly Descent[] = ["father", "mother", "both"];
/** The descents stems can follow: a stem needs one line. */
export const LINE_DESCENTS: readonly Descent[] = ["father", "mother"];

export interface Family {
  /** The parents by birth or an unknown link, as `birthParents` places them. */
  father: Map<string, string>;
  mother: Map<string, string>;
  partners: Map<string, string[]>;
  /** The parent a child's line goes through, by the chosen descent. */
  line: Map<string, string>;
  /** Children through that parent: one line each. */
  lineChildren: Map<string, string[]>;
  /** Children through any family the person is a partner in. */
  children: Map<string, string[]>;
}

export const birthKey = (snapshot: TreeSnapshot, id: string): number =>
  birthOf(snapshot, id)?.dateSortMin ?? Number.MAX_SAFE_INTEGER;

/** Sorts persons by birth, whoever has no date last. */
export const byBirth =
  (snapshot: TreeSnapshot) =>
  (a: string, b: string): number =>
    birthKey(snapshot, a) - birthKey(snapshot, b);

const add = (map: Map<string, string[]>, key: string, value: string) => {
  const list = map.get(key) ?? [];
  if (!list.includes(value)) {
    list.push(value);
  }
  map.set(key, list);
};

/** The partners of a person who are in the tree: a reach may leave out an earlier one. */
const partnersIn = (snapshot: TreeSnapshot, id: string): string[] => {
  const own: string[] = [];
  for (const familyId of snapshot.familiesByPartner.get(id) ?? []) {
    for (const partner of snapshot.partnersByFamily.get(familyId) ?? []) {
      const { personId } = partner;
      if (
        personId !== id &&
        snapshot.persons.has(personId) &&
        !own.includes(personId)
      ) {
        own.push(personId);
      }
    }
  }
  return own;
};

const SEX_ORDER: Readonly<Record<Sex, number>> = { F: 2, M: 0, U: 1, X: 1 };

/**
 * The parents a person was born to, in the father's and in the mother's
 * place: the man and the woman, and where that does not decide it (two
 * mothers, or a sex nobody entered) the two in their order, so that no
 * parent's line is lost.
 */
export const birthParents = (
  snapshot: TreeSnapshot,
  personId: string
): { father?: string; mother?: string } => {
  const sexOf = (id: string) => snapshot.persons.get(id)?.sex ?? "U";
  // Each once: a child may be linked to two families of the same father.
  const born = [
    ...new Set(
      parentsOf(snapshot, personId)
        .filter(({ relation }) => isBiological(relation))
        .map(({ parentId }) => parentId)
    ),
  ].toSorted((a, b) => SEX_ORDER[sexOf(a)] - SEX_ORDER[sexOf(b)]);
  const [first, ...others] = born;
  if (first !== undefined && others.length === 0 && sexOf(first) === "F") {
    return { mother: first };
  }
  return {
    father: first,
    mother: others.find((id) => sexOf(id) === "F") ?? others[0],
  };
};

export const familyOf = (
  snapshot: TreeSnapshot,
  descent: Descent = "father"
): Family => {
  const father = new Map<string, string>();
  const mother = new Map<string, string>();
  const partners = new Map<string, string[]>();
  const children = new Map<string, string[]>();
  const lineChildren = new Map<string, string[]>();
  const line = new Map<string, string>();
  for (const id of snapshot.persons.keys()) {
    for (const { parentId, relation } of parentsOf(snapshot, id)) {
      if (isBiological(relation)) {
        add(children, parentId, id);
      }
    }
    const places = birthParents(snapshot, id);
    if (places.father !== undefined) {
      father.set(id, places.father);
    }
    if (places.mother !== undefined) {
      mother.set(id, places.mother);
    }
    partners.set(id, partnersIn(snapshot, id));
  }
  const [first, second] =
    descent === "mother" ? [mother, father] : [father, mother];
  for (const id of snapshot.persons.keys()) {
    const parent = first.get(id) ?? second.get(id);
    if (parent) {
      line.set(id, parent);
      add(lineChildren, parent, id);
    }
  }
  for (const map of [children, lineChildren]) {
    for (const [parent, list] of map) {
      map.set(parent, list.toSorted(byBirth(snapshot)));
    }
  }
  return { children, father, line, lineChildren, mother, partners };
};

export const ancestorsOf = (family: Family, personId: string): Set<string> => {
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

/** A field before it is placed: its angles as shares of the whole sweep. */
export interface Field {
  personId: string;
  depth: number;
  from: number;
  to: number;
  married: boolean;
  /** The child of the middle person this field descends from. */
  branch: string | null;
}

/**
 * The descendants of `rootId` as fields, each as wide as the descendants
 * it leads to; a partner from `partnersOf` takes one slot beside the
 * person. Persons in `seen` are left out, so nobody is drawn twice, but
 * for a descendant who stands beside the cousin they married and has
 * children with someone else: those need a field of theirs to stand over.
 */
export const fieldsBelow = (
  rootId: string,
  childrenOf: (id: string) => readonly string[],
  partnersOf: (id: string) => readonly string[],
  maxDepth: number,
  seen: Set<string>,
  otherParentOf: (kid: string, parent: string) => string | null = () => null
): Field[] => {
  const fields: Field[] = [];
  /** Who has a place only beside a partner so far. */
  const beside = new Set<string>();
  let slots = 0;
  const isOpen = (id: string, depth: number): boolean =>
    !seen.has(id) ||
    (beside.has(id) &&
      depth < maxDepth &&
      childrenOf(id).some((kid) => !seen.has(kid)));
  const visit = (id: string, depth: number, branch: string | null): void => {
    seen.add(id);
    beside.delete(id);
    const start = slots;
    const kids =
      depth >= maxDepth
        ? []
        : childrenOf(id).filter((kid) => isOpen(kid, depth + 1));
    const partners =
      depth === 0 ? [] : partnersOf(id).filter((partner) => !seen.has(partner));
    for (const partner of partners) {
      seen.add(partner);
      beside.add(partner);
    }
    // Patchwork: the children of each partner stand together, in the order
    // of the partners after them; children with no partner drawn come first.
    const withPartner = new Set(partners);
    const ordered = [
      ...kids.filter((kid) => !withPartner.has(otherParentOf(kid, id) ?? "")),
      ...partners.flatMap((partner) =>
        kids.filter((kid) => otherParentOf(kid, id) === partner)
      ),
    ];
    for (const kid of ordered) {
      if (isOpen(kid, depth + 1)) {
        visit(kid, depth + 1, branch ?? kid);
      }
    }
    if (slots === start) {
      slots += 1;
    }
    fields.push({
      branch,
      depth,
      from: start,
      married: false,
      personId: id,
      to: slots,
    });
    for (const partner of partners) {
      fields.push({
        branch,
        depth,
        from: slots,
        married: true,
        personId: partner,
        to: slots + 1,
      });
      slots += 1;
    }
  };
  visit(rootId, 0, null);
  const total = Math.max(1, slots);
  for (const field of fields) {
    field.from /= total;
    field.to /= total;
  }
  return fields;
};

/** The parent of `kid` other than `parent`, as `family` knows them. */
export const otherParentIn =
  (family: Family) =>
  (kid: string, parent: string): string | null =>
    [family.father.get(kid), family.mother.get(kid)].find(
      (other) => other !== undefined && other !== parent
    ) ?? null;

export const radii = (depth: number): [number, number] =>
  depth === 0 ? [0, CORE] : [CORE + (depth - 1) * RING, CORE + depth * RING];

export const point = (
  cx: number,
  cy: number,
  radius: number,
  angle: number
): [number, number] => [
  cx + radius * Math.cos(angle),
  cy + radius * Math.sin(angle),
];

const round = (value: number): string => value.toFixed(2);

const circle = (cx: number, cy: number, radius: number, sweep: 0 | 1) =>
  `M${round(cx + radius)},${round(cy)}a${round(radius)},${round(radius)} 0 1 ${sweep} ${round(-2 * radius)},0a${round(radius)},${round(radius)} 0 1 ${sweep} ${round(2 * radius)},0Z`;

/** A field that goes all the way round, to within this angle. */
const WHOLE_RING = 2 * Math.PI - 1e-6;

/** Whether a field goes all the way round its ring. */
export const isWholeRing = ({
  from,
  to,
}: Pick<Sector, "from" | "to">): boolean => to - from >= WHOLE_RING;

/** A ring sector between two radii and two angles (radians). */
const sectorPath = (
  cx: number,
  cy: number,
  inner: number,
  outer: number,
  from: number,
  to: number
): string => {
  if (isWholeRing({ from, to })) {
    const ring = circle(cx, cy, outer, 0);
    return inner > 0 ? `${ring}${circle(cx, cy, inner, 1)}` : ring;
  }
  const large = to - from > Math.PI ? 1 : 0;
  const [ax, ay] = point(cx, cy, outer, from);
  const [bx, by] = point(cx, cy, outer, to);
  if (inner <= 0) {
    return `M${round(cx)},${round(cy)}L${round(ax)},${round(ay)}A${round(outer)},${round(outer)} 0 ${large} 1 ${round(bx)},${round(by)}Z`;
  }
  const [px, py] = point(cx, cy, inner, to);
  const [qx, qy] = point(cx, cy, inner, from);
  return `M${round(ax)},${round(ay)}A${round(outer)},${round(outer)} 0 ${large} 1 ${round(bx)},${round(by)}L${round(px)},${round(py)}A${round(inner)},${round(inner)} 0 ${large} 0 ${round(qx)},${round(qy)}Z`;
};

/** Corners are rounded by at most this share of a field's width or length. */
const MOST_ROUNDING = 0.4;

/**
 * A ring sector with its four corners rounded by `corner`, or less where
 * the field is too narrow for it; square where there is no room at all.
 */
export const roundedSectorPath = (
  { cx, cy, inner, outer, from, to }: Sector,
  corner: number
): string => {
  const span = to - from;
  const room = Math.min(outer - inner, span * Math.max(inner, 0));
  const radius = Math.min(corner, room * MOST_ROUNDING);
  if (radius <= 0.05 || inner <= 0 || isWholeRing({ from, to })) {
    return sectorPath(cx, cy, inner, outer, from, to);
  }
  const outerTurn = Math.asin(radius / (outer - radius));
  const innerTurn = Math.asin(radius / (inner + radius));
  const outerSide = (outer - radius) * Math.cos(outerTurn);
  const innerSide = (inner + radius) * Math.cos(innerTurn);
  // Each arc is shorter than the span by its own turns, the inner one more so.
  const outerLarge = span - 2 * outerTurn > Math.PI ? 1 : 0;
  const innerLarge = span - 2 * innerTurn > Math.PI ? 1 : 0;
  const at = (distance: number, angle: number) =>
    point(cx, cy, distance, angle)
      .map((value) => round(value))
      .join(",");
  const r = round(radius);
  const sides = `L${at(outerSide, from)}A${r},${r} 0 0 1 ${at(outer, from + outerTurn)}A${round(outer)},${round(outer)} 0 ${outerLarge} 1 ${at(outer, to - outerTurn)}A${r},${r} 0 0 1 ${at(outerSide, to)}L${at(innerSide, to)}A${r},${r} 0 0 1 ${at(inner, to - innerTurn)}`;
  const back = `A${round(inner)},${round(inner)} 0 ${innerLarge} 0 ${at(inner, from + innerTurn)}A${r},${r} 0 0 1 ${at(innerSide, from)}Z`;
  return `M${at(innerSide, from)}${sides}${back}`;
};

const degrees = (angle: number): number => (angle * 180) / Math.PI;

/** Turns a text so that it never stands on its head. */
const upright = (deg: number): number => {
  const turned = ((deg % 360) + 360) % 360;
  return turned > 90 && turned < 270 ? deg + 180 : deg;
};

export interface Names {
  full: (id: string) => string;
  /** The name without `surname`, when that is the person's surname. */
  without: (id: string, surname: string) => string;
  surname: (id: string) => string;
  /** The surname with what stands before it ("von Lindenau"); empty without one. */
  wholeSurname: (id: string) => string;
}

/** The words every layout needs for names: how they are shown, and none. */
export interface NameWords {
  unnamed: string;
  /** In full, or the name a person went by with the surname ("short"). */
  nameStyle: NameStyle;
}

export const namesOf = (
  snapshot: TreeSnapshot,
  { unnamed, nameStyle }: NameWords
): Names => {
  /** The primary name in the script names are shown in on this device. */
  const shownName = (id: string): PersonName | undefined => {
    const name = primaryName(snapshot, id);
    if (!name) {
      return undefined;
    }
    const shown = shownForm(name, snapshot.nameScript);
    // A call name belongs to the script it was written in: a Latin form
    // swapped in has none of its own.
    const callName = shown === name ? name.callName : null;
    return { ...shown, callName, forms: null };
  };
  return {
    full: (id) => displayName(snapshot, id, nameStyle) || unnamed,
    surname: (id) => shownName(id)?.surname?.trim() ?? "",
    wholeSurname: (id) => {
      const name = shownName(id);
      const surname = name?.surname?.trim();
      return surname
        ? [name?.surnamePrefix?.trim(), surname].filter(Boolean).join(" ")
        : "";
    },
    without: (id, surname) => {
      const name = shownName(id);
      const full = formatName(name, nameStyle) || unnamed;
      if (!(name && surname) || name.surname?.trim() !== surname) {
        return full;
      }
      const given = formatName(
        { ...name, surname: null, surnamePrefix: null },
        nameStyle
      );
      return given || full;
    },
  };
};

/** A name in two lines when it has more than one word. */
export const twoLines = (name: string): string[] => {
  const words = name.split(" ");
  return words.length > 1
    ? [words.slice(0, -1).join(" "), words.at(-1) ?? ""]
    : [name];
};

/** A placed field with its name, ready to draw. */
export interface RingSegment {
  personId: string;
  /** The name runs along the ring rather than across it. */
  along: boolean;
  /** Married into the family: paler. */
  married: boolean;
  /** Stands out: an ancestor of the person the poster is made for. */
  strong: boolean;
  /** Index of its colour. */
  hue: number;
  depth: number;
  /** Angle the field spans, in radians. */
  sweep: number;
  path: string;
  /** The name in one or two lines; none when there is no room for it. */
  lines: string[];
  /** Years under the name, where the field has room for them. */
  years: string | null;
  /** How far each line (the years last) stands from the middle, in font heights. */
  offsets: number[];
  fontSize: number;
  /** The middle of the name, and how far it is turned. */
  x: number;
  y: number;
  rotate: number;
  /** The middle of the field. */
  centre: readonly [number, number];
  /** Where the field lies, to draw it again with rounded corners. */
  sector: Sector;
  /** A parent's two sides, whose colours the field blends (`hue` stays the group). */
  pair?: readonly [number, number];
}

/**
 * Where on its ring a name bent along it stands: the middle of its field,
 * at the top of a field all the way round.
 */
export const nameMiddle = (sector: Pick<Sector, "from" | "to">): number =>
  isWholeRing(sector) ? -Math.PI / 2 : (sector.from + sector.to) / 2;

/** A ring sector: its middle, radii and angles (radians). */
export interface Sector {
  cx: number;
  cy: number;
  inner: number;
  outer: number;
  from: number;
  to: number;
}

interface SegmentInput {
  personId: string;
  depth: number;
  married: boolean;
  strong: boolean;
  hue: number;
  /** Absolute angles, in radians. */
  from: number;
  to: number;
  text: string;
  /** Width of a text in font heights, as the poster's font sets it. */
  measure: (text: string) => number;
  years: string;
  /** Radii of the ring, where they are not those of `radii(depth)`. */
  ring?: readonly [number, number];
}

/** Height of a name's line and the step to the next, in font heights. */
const LINE = 1;
const LINE_STEP = 1.15;
/** The years under a name: their size and their step from the name. */
export const YEARS_SIZE = 0.78;
const YEARS_STEP = 1.05;
/** Room kept between a name and the edges of its field, in mm. */
const FIELD_PAD = 0.8;
/** A second line must make a name this much larger to be worth it. */
const WRAP_GAIN = 1.25;
/** Years are left out when they would shrink the name below this share. */
const YEARS_KEEP = 0.85;
/** Steps of the search for the largest size that fits. */
const FIT_STEPS = 18;

/** Lines of a name: as one, or split in two where the wider line is shortest. */
const splits = (
  text: string,
  measure: (text: string) => number
): string[][] => {
  const two = narrowestSplit(text, measure);
  return two ? [[text], two.lines] : [[text]];
};

/** A block of lines, in font heights: its width, height, and the offset of each line's middle from the block's middle. */
interface Block {
  lines: string[];
  years: string | null;
  width: number;
  height: number;
  offsets: number[];
}

const blockOf = (
  lines: string[],
  years: string | null,
  measure: (text: string) => number
): Block => {
  const middles = lines.map((_, index) => index * LINE_STEP);
  const last = middles.at(-1) ?? 0;
  const yearsMiddle = last + YEARS_STEP;
  const top = -LINE / 2;
  const bottom = years ? yearsMiddle + YEARS_SIZE / 2 : last + LINE / 2;
  const shift = (top + bottom) / 2;
  const widths = lines.map((line) => measure(line));
  if (years) {
    widths.push(measure(years) * YEARS_SIZE);
    middles.push(yearsMiddle);
  }
  return {
    height: bottom - top,
    lines,
    offsets: middles.map((middle) => middle - shift),
    width: Math.max(MIN_WIDTH, ...widths),
    years,
  };
};

/**
 * Whether a straight block `width` × `height` (mm) fits the field: along
 * the ring (its middle on the middle radius, upright to it) or across it
 * (from just outside the inner edge outwards).
 */
const fits = (
  along: boolean,
  width: number,
  height: number,
  [inner, outer]: readonly [number, number],
  half: number
): boolean => {
  const [deep, wide] = along ? [height, width] : [width, height];
  const near = along ? (inner + outer) / 2 - deep / 2 : inner + FIELD_PAD;
  const far = near + deep;
  if (
    near < inner + FIELD_PAD ||
    Math.hypot(far, wide / 2) > outer - FIELD_PAD
  ) {
    return false;
  }
  // A field of half a turn or more leaves a straight block room sideways.
  if (half >= Math.PI / 2) {
    return true;
  }
  return Math.atan2(wide / 2, near) + FIELD_PAD / near <= half;
};

/** The largest size, up to `MAX_FONT`, at which `block` fits the field. */
const largest = (
  block: Block,
  along: boolean,
  ring: readonly [number, number],
  half: number
): number => {
  let low = 0;
  let high = MAX_FONT;
  for (let step = 0; step < FIT_STEPS; step += 1) {
    const size = (low + high) / 2;
    if (fits(along, block.width * size, block.height * size, ring, half)) {
      low = size;
    } else {
      high = size;
    }
  }
  return low;
};

interface Fitted {
  block: Block;
  along: boolean;
  size: number;
}

/** The way a name fits its field largest: along or across, in one or two lines, with or without years. */
const bestFit = (
  input: SegmentInput,
  ring: readonly [number, number],
  half: number
): Fitted => {
  // The blocks a name can take, measured once for both ways of setting it.
  const blocks = splits(input.text, input.measure).map((lines, index) => ({
    bare: blockOf(lines, null, input.measure),
    dated: input.years ? blockOf(lines, input.years, input.measure) : null,
    gain: index === 0 ? 1 : WRAP_GAIN,
  }));
  let best: Fitted = {
    along: true,
    block: blocks[0]?.bare ?? blockOf([input.text], null, input.measure),
    size: 0,
  };
  for (const along of [true, false]) {
    for (const { bare, dated, gain } of blocks) {
      const size = largest(bare, along, ring, half);
      const datedSize = dated ? largest(dated, along, ring, half) : 0;
      const next =
        dated && datedSize >= size * YEARS_KEEP
          ? { along, block: dated, size: datedSize }
          : { along, block: bare, size };
      if (next.size > best.size * gain) {
        best = next;
      }
    }
  }
  return best;
};

/**
 * Where the middle of a name set across the ring stands: halfway between
 * the innermost place it fits (just outside the inner edge, where the field
 * is narrowest) and the outermost (its outer corners at the outer edge), so
 * it reads centred in its field.
 */
const acrossMiddle = (
  block: Block,
  size: number,
  [inner, outer]: readonly [number, number]
): number => {
  const length = block.width * size;
  const near = inner + FIELD_PAD;
  const reach = (outer - FIELD_PAD) ** 2 - ((block.height * size) / 2) ** 2;
  const far = reach > 0 ? Math.sqrt(reach) - length : near;
  return (near + Math.max(near, far)) / 2 + length / 2;
};

/** Places a name in its field: along the ring or across it, in one or two lines, as it is largest. */
export const ringSegment = (
  input: SegmentInput,
  cx: number,
  cy: number
): RingSegment => {
  const ring = input.ring ?? radii(input.depth);
  const [inner, outer] = ring;
  const { from, to } = input;
  const span = to - from;
  const middle = (inner + outer) / 2;
  const angle = (from + to) / 2;
  const { block, along, size: fontSize } = bestFit(input, ring, span / 2);
  const shown = fontSize >= MIN_FONT;
  const distance = along ? middle : acrossMiddle(block, fontSize, ring);
  const [x, y] = point(cx, cy, distance, angle);
  return {
    along,
    centre: point(cx, cy, middle, angle),
    depth: input.depth,
    fontSize,
    hue: input.hue,
    lines: shown ? block.lines : [],
    married: input.married,
    offsets: block.offsets,
    path: sectorPath(cx, cy, inner, outer, from, to),
    sector: { cx, cy, from, inner, outer, to },
    personId: input.personId,
    rotate: upright(degrees(angle) + (along ? 90 : 0)),
    strong: input.strong,
    sweep: span,
    x,
    y,
    years: shown ? block.years : null,
  };
};
