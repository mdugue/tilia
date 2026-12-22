import { toRoman } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import { OTHER, SIDES } from "./colours";
import type { LegendEntry } from "./colours";
import type { Measure } from "./metrics";
import {
  familyOf,
  fieldsBelow,
  namesOf,
  otherParentIn,
  ringSegment,
  twoLines,
} from "./rings";
import type { NameWords, RingSegment, Sector } from "./rings";

/**
 * A person in the middle of one round chart: the ancestors above in rings
 * of equal slots (father left, mother right), the descendants below or all
 * around, each field as wide as the descendants it leads to and partners
 * beside the person they married. In millimetres at scale 1.
 */
type FanPart = "ancestors" | "descendants" | "both";

/** Radius of the middle disc. */
const DISC = 20;
/** Width of each ring, from the first outwards; the last one repeats. */
const RINGS = [19, 19, 22, 26, 30] as const;
const MARGIN = 10;
/** Lifespan and partner stand smaller in the middle (as `DiscText` draws them). */
const PARTNER_SCALE = 0.8;
const YEARS_SCALE = 0.8;
const MAX_ROOT_FONT = 5.5;

export interface FanWords extends NameWords {
  /** How wide a text is in the poster's font, in font heights. */
  width: Measure;
  /** Lifespan as printed under a name. */
  years: (personId: string) => string;
  /** Legend: the side of a grandparent. */
  side: (name: string) => string;
  /** Legend: the descendants of a child. */
  branch: (name: string) => string;
}

interface FanCentre {
  personId: string;
  x: number;
  y: number;
  radius: number;
  lines: string[];
  partner: string | null;
  partnerId: string | null;
  years: string;
  fontSize: number;
}

export interface FanPoster {
  segments: RingSegment[];
  /** The number of each generation of ancestors, before its ring. */
  marks: { label: string; x: number; y: number }[];
  /** Where a title or greeting stands: flush on the free side of a turned fan. */
  align: TitleAlign;
  centre: FanCentre;
  legend: LegendEntry[];
  width: number;
  height: number;
  shown: number;
  nameSizes: number[];
  /**
   * Fields of ancestors no one knows yet, where their ring is drawn
   * anyway: left empty, so the fan keeps its form and shows what is open.
   */
  empty: Sector[];
}

/** Inner and outer radius of ring `depth` (the disc is depth 0). */
const fanRing = (depth: number): [number, number] => {
  let inner = DISC;
  for (let ring = 1; ring < depth; ring += 1) {
    inner += RINGS[Math.min(ring, RINGS.length) - 1] ?? 0;
  }
  return depth === 0
    ? [0, DISC]
    : [inner, inner + (RINGS[Math.min(depth, RINGS.length) - 1] ?? 0)];
};

/** The part `band` of a ring, by shares of its width. */
const banded = (
  [inner, outer]: [number, number],
  band: readonly [number, number] = [0, 1]
): [number, number] => [
  inner + (outer - inner) * band[0],
  inner + (outer - inner) * band[1],
];

/** Where the ancestors and the descendants go, as start and end angles. */
const SWEEPS: Record<
  FanPart,
  { up: [number, number] | null; down: [number, number] | null }
> = {
  // The ancestors as a classic fan, open at the bottom.
  ancestors: { down: null, up: [(-7 * Math.PI) / 6, Math.PI / 6] },
  both: { down: [Math.PI, 0], up: [-Math.PI, 0] },
  descendants: { down: [-Math.PI / 2, (3 * Math.PI) / 2], up: null },
};

interface Draft {
  personId: string;
  depth: number;
  married: boolean;
  hue: number;
  /** Shares of the sweep. */
  from: number;
  to: number;
  /** The part of its ring the field takes, from the inner edge (0) to the outer (1). */
  band?: readonly [number, number];
  /** A field without its name: the rest of a person drawn elsewhere. */
  quiet?: boolean;
  /** A parent's two sides, whose colours their field mixes. */
  pair?: readonly [number, number];
}

/** The room of an ancestor no one knows, in shares of the sweep. */
interface Gap {
  depth: number;
  from: number;
  to: number;
}

/** A partner beside a descendant leaves this share of the ring free towards the middle. */
const PARTNER_INSET = 0.24;
/** In families, the descendant takes the inner share of the ring, partners the outer. */
const FAMILY_SPLIT = 0.56;

/** How much of a parent's room goes by the generations behind them, not in equal halves. */
const BY_DEPTH = 0.5;

/**
 * The ancestors as fields, father before mother. Each pair of parents
 * shares their child's room in halves, or, `weighted`, half in halves and
 * half by how many ends of lines lie behind each, so a deep line gets
 * room for its names. The person's own parents always take half each.
 */
const ancestorDrafts = (
  rootId: string,
  family: ReturnType<typeof familyOf>,
  generations: number,
  weighted: boolean
): { drafts: Draft[]; empty: Gap[] } => {
  const drafts: Draft[] = [];
  const empty: Gap[] = [];
  const parentsOf = (id: string): (string | undefined)[] => [
    family.father.get(id),
    family.mother.get(id),
  ];
  const ends = new Map<string, number>();
  // Keyed by depth too: an ancestor met twice is cut off at the limit differently.
  const endsBehind = (id: string, depth: number): number => {
    const key = `${id}:${depth}`;
    const known = ends.get(key);
    if (known !== undefined) {
      return known;
    }
    const parents =
      depth + 1 < generations
        ? parentsOf(id).filter((parent) => parent !== undefined)
        : [];
    const count =
      parents.length === 0
        ? 1
        : parents.reduce(
            (sum, parent) => sum + endsBehind(parent, depth + 1),
            0
          );
    ends.set(key, count);
    return count;
  };
  /** The share of `[from, to]` each parent takes, father first. */
  const shares = (id: string, depth: number): number[] => {
    const parents = parentsOf(id);
    if (!weighted || depth === 0) {
      return [0.5, 0.5];
    }
    const present = parents.filter((parent) => parent !== undefined);
    const total = present.reduce(
      (sum, parent) => sum + endsBehind(parent, depth + 1),
      0
    );
    return parents.map((parent) =>
      parent === undefined
        ? 0
        : (1 - BY_DEPTH) / present.length +
          (BY_DEPTH * endsBehind(parent, depth + 1)) / total
    );
  };
  const visit = (
    id: string,
    sosa: number,
    depth: number,
    from: number,
    to: number
  ): void => {
    if (depth >= generations) {
      return;
    }
    if (depth > 0) {
      const index = sosa - 2 ** depth;
      const side = depth >= 2 ? Math.floor(index / 2 ** (depth - 2)) : OTHER;
      // A parent stands over the two sides of their own parents.
      const sides =
        depth === 1 && depth + 1 < generations
          ? parentsOf(id).flatMap((parent, k) =>
              parent ? [index * 2 + k] : []
            )
          : [];
      const [first, second] = sides;
      drafts.push({
        depth,
        from,
        hue: side,
        married: false,
        ...(first === undefined
          ? {}
          : { pair: [first, second ?? first] as const }),
        personId: id,
        to,
      });
    }
    const split = shares(id, depth);
    let at = from;
    for (const [index, parent] of parentsOf(id).entries()) {
      const width = (to - from) * (split[index] ?? 0);
      if (parent) {
        visit(parent, sosa * 2 + index, depth + 1, at, at + width);
      } else if (width > 0 && depth + 1 < generations) {
        empty.push({ depth: depth + 1, from: at, to: at + width });
      }
      at += width;
    }
  };
  visit(rootId, 1, 0, 0, 1);
  return { drafts, empty };
};

/** `rootId` and their descendants down to `maxDepth` generations. */
const descendantsWithin = (
  family: ReturnType<typeof familyOf>,
  rootId: string,
  maxDepth: number
): Set<string> => {
  const found = new Set<string>();
  const gather = (id: string, depth: number): void => {
    if (depth > maxDepth || found.has(id)) {
      return;
    }
    found.add(id);
    for (const kid of family.children.get(id) ?? []) {
      gather(kid, depth + 1);
    }
  };
  gather(rootId, 0);
  return found;
};

/**
 * Families as one: a descendant spans the inner part of their ring over
 * all their children, and each partner the outer part over the children
 * they have together, so the children of a couple stand under both.
 */
const familyFields = (
  rootId: string,
  family: ReturnType<typeof familyOf>,
  maxDepth: number
): (Omit<Draft, "hue"> & { branch: string | null })[] => {
  const fields: (Omit<Draft, "hue"> & { branch: string | null })[] = [];
  const seen = new Set<string>();
  // Descendants still to come keep their own field when they married in.
  const descendants = descendantsWithin(family, rootId, maxDepth);
  let slots = 0;
  const otherParent = otherParentIn(family);
  /** The partners of `id` not drawn yet; those who are no descendants are drawn here. */
  const claimPartners = (id: string, depth: number): string[] => {
    if (depth === 0) {
      return [];
    }
    const partners = (family.partners.get(id) ?? []).filter(
      (other) => !seen.has(other)
    );
    for (const partner of partners) {
      if (!descendants.has(partner)) {
        seen.add(partner);
      }
    }
    return partners;
  };
  const visit = (id: string, depth: number, branch: string | null): void => {
    seen.add(id);
    const start = slots;
    const kids =
      depth >= maxDepth
        ? []
        : (family.children.get(id) ?? []).filter((kid) => !seen.has(kid));
    const partners = claimPartners(id, depth);
    const withPartner = new Set(partners);
    const alone = kids.filter((kid) => {
      const other = otherParent(kid, id);
      return other === null || !withPartner.has(other);
    });
    for (const kid of alone) {
      visit(kid, depth + 1, branch ?? kid);
    }
    if (alone.length === 0 && partners.length === 0 && kids.length === 0) {
      slots += 1;
    }
    const aloneEnd = slots;
    for (const partner of partners) {
      const from = slots;
      for (const kid of kids) {
        if (!seen.has(kid) && otherParent(kid, id) === partner) {
          visit(kid, depth + 1, branch ?? kid);
        }
      }
      if (slots === from) {
        slots += 1;
      }
      fields.push({
        band: [FAMILY_SPLIT, 1],
        branch,
        depth,
        from,
        married: true,
        personId: partner,
        to: slots,
      });
    }
    const paired = partners.length > 0;
    fields.push({
      band: paired ? [0, FAMILY_SPLIT] : [0, 1],
      branch,
      depth,
      from: start,
      married: false,
      personId: id,
      to: slots,
    });
    // Children with no partner known stand under the descendant alone.
    if (paired && aloneEnd > start) {
      fields.push({
        band: [FAMILY_SPLIT, 1],
        branch,
        depth,
        from: start,
        married: false,
        personId: id,
        quiet: true,
        to: aloneEnd,
      });
    }
  };
  visit(rootId, 0, null);
  const total = Math.max(1, slots);
  return fields.map((field) => ({
    ...field,
    from: field.from / total,
    to: field.to / total,
  }));
};

const descendantDrafts = (
  rootId: string,
  family: ReturnType<typeof familyOf>,
  generations: number,
  branches: Map<string, number>,
  families: boolean
): Draft[] => {
  const fields = families
    ? familyFields(rootId, family, generations - 1)
    : fieldsBelow(
        rootId,
        (id) => family.children.get(id) ?? [],
        (id) => family.partners.get(id) ?? [],
        generations - 1,
        new Set(),
        otherParentIn(family)
      ).map((field) => ({
        ...field,
        band: field.married ? ([PARTNER_INSET, 1] as const) : undefined,
      }));
  return fields
    .filter((field) => field.depth > 0)
    .map(({ branch, ...field }) => ({
      ...field,
      hue: branch === null ? OTHER : (branches.get(branch) ?? OTHER),
    }));
};

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** The corners of what a sweep covers, to size the sheet. */
const extent = (radius: number, sweeps: ([number, number] | null)[]): Box => {
  const box = { bottom: DISC, left: -DISC, right: DISC, top: -DISC };
  const STEPS = 90;
  for (const sweep of sweeps) {
    if (!sweep) {
      continue;
    }
    const [from, to] = sweep;
    for (let step = 0; step <= STEPS; step += 1) {
      const angle = from + ((to - from) * step) / STEPS;
      const x = radius * Math.cos(angle);
      const y = radius * Math.sin(angle);
      box.left = Math.min(box.left, x);
      box.right = Math.max(box.right, x);
      box.top = Math.min(box.top, y);
      box.bottom = Math.max(box.bottom, y);
    }
  }
  return box;
};

/**
 * How a fan of ancestors lies on the sheet: as a whole circle would, with
 * the person in the middle; held tight around what is drawn; turned to
 * the side where it grows largest; or as a quarter from a corner.
 */
export type FanForm = "centred" | "tight" | "side" | "corner";
export const FAN_FORMS: readonly FanForm[] = [
  "centred",
  "tight",
  "side",
  "corner",
];
/** The forms that turn or fold the fan: for its ancestors alone. */
export const SHAPED_FORMS: readonly FanForm[] = ["side", "corner"];

/** The form a fan of `part` is drawn in: a turned or corner fan needs the ancestors alone, else it lies close fitted. */
export const fanFormOf = (part: FanPart | "everyone", form: FanForm): FanForm =>
  part === "ancestors" || !SHAPED_FORMS.includes(form) ? form : "tight";

/** Whether a fan of `part` shows ancestors, coloured by the grandparents' four sides. */
export const hasSides = (part: FanPart | "everyone"): boolean =>
  part !== "everyone" && SWEEPS[part].up !== null;

/** Where a title or greeting stands over the drawing. */
export type TitleAlign = "middle" | "start" | "end";

/** A turned fan is turned at most this far, either way, in steps of `TURN_STEP`. */
const MOST_TURN = Math.PI / 4;
const TURN_STEP = Math.PI / 36;
/** Width over height of an upright sheet, the room a turned fan is made to fill. */
const ROOM_SHAPE = 0.8;
const CORNER_SWEEP: [number, number] = [-Math.PI / 2, 0];
/** Points taken along a field's outer edge to see how far it reaches. */
const EDGE_STEPS = 8;
/** Generation marks stand this far before the first field, in mm. */
const MARK_GAP = 3.5;

/** A field placed on its ring, between angles `a` and `b`. */
interface PlacedField {
  depth: number;
  band?: readonly [number, number];
  a: number;
  b: number;
}

/** Points along a field's outer edge, around a middle at 0, 0. */
const outerPoints = (field: PlacedField): [number, number][] => {
  const [, outer] = banded(fanRing(field.depth), field.band);
  return Array.from({ length: EDGE_STEPS + 1 }, (_, step) => {
    const angle = field.a + ((field.b - field.a) * step) / EDGE_STEPS;
    return [outer * Math.cos(angle), outer * Math.sin(angle)];
  });
};

/** The corners of what the fields cover, around a middle at 0, 0. */
const drawnExtent = (fields: PlacedField[]): Box => {
  const box = { bottom: DISC, left: -DISC, right: DISC, top: -DISC };
  const add = (x: number, y: number) => {
    box.left = Math.min(box.left, x);
    box.right = Math.max(box.right, x);
    box.top = Math.min(box.top, y);
    box.bottom = Math.max(box.bottom, y);
  };
  for (const field of fields) {
    const [inner] = banded(fanRing(field.depth), field.band);
    add(inner * Math.cos(field.a), inner * Math.sin(field.a));
    add(inner * Math.cos(field.b), inner * Math.sin(field.b));
    for (const [x, y] of outerPoints(field)) {
      add(x, y);
    }
  }
  return box;
};

/** Where angles of a sweep go for a field's shares. */
const anglesOf = (
  draft: Pick<Draft, "from" | "to">,
  [start, end]: [number, number]
): { a: number; b: number } => {
  const a = start + (end - start) * draft.from;
  const b = start + (end - start) * draft.to;
  return { a: Math.min(a, b), b: Math.max(a, b) };
};

/** Fields with their angles in `range`; none without a range. */
const placed = (drafts: Draft[], range: [number, number] | null) =>
  range ? drafts.map((draft) => ({ draft, ...anglesOf(draft, range) })) : [];

/** The turn of the ancestors' sweep that lets the fan grow largest in a room `shape` wide for 1 high. */
const bestTurn = (
  drafts: Draft[],
  sweep: [number, number],
  shape: number
): number => {
  let best = { size: 0, turn: 0 };
  for (let turn = -MOST_TURN; turn <= MOST_TURN + 1e-9; turn += TURN_STEP) {
    const turned: [number, number] = [sweep[0] + turn, sweep[1] + turn];
    const box = drawnExtent(
      drafts.map((draft) => ({ ...draft, ...anglesOf(draft, turned) }))
    );
    const size = Math.min(
      shape / (box.right - box.left),
      1 / (box.bottom - box.top)
    );
    // Upright wins a tie: a turn must buy room.
    if (
      size > best.size * 1.01 ||
      (Math.abs(turn) < 1e-9 && size >= best.size)
    ) {
      best = { size, turn };
    }
  }
  return best.turn;
};

/**
 * The side of the drawing with more free room above it, where a greeting
 * or title is set flush: the half whose highest field stands lower.
 */
const freeSide = (fields: PlacedField[], middle: number): TitleAlign => {
  let left = Number.POSITIVE_INFINITY;
  let right = Number.POSITIVE_INFINITY;
  for (const field of fields) {
    for (const [x, y] of outerPoints(field)) {
      if (x < middle) {
        left = Math.min(left, y);
      } else {
        right = Math.min(right, y);
      }
    }
  }
  return left >= right ? "start" : "end";
};

/**
 * The empty fields of a fan: only where the ring is drawn for someone, so
 * they never make the fan larger; the person's own parents are too large
 * to leave open.
 */
const gapsIn = (
  { drafts, empty }: { drafts: Draft[]; empty: Gap[] },
  sweep: [number, number] | null,
  wanted: boolean
): PlacedField[] => {
  if (!(sweep && wanted)) {
    return [];
  }
  const deepest = Math.max(0, ...drafts.map((draft) => draft.depth));
  return empty
    .filter((gap) => gap.depth > 1 && gap.depth <= deepest)
    .map((gap) => ({ depth: gap.depth, ...anglesOf(gap, sweep) }));
};

/** Where a field lies on the sheet, around the middle at `cx`, `cy`. */
const sectorOf = (
  { depth, a, b }: PlacedField,
  cx: number,
  cy: number
): Sector => {
  const [inner, outer] = fanRing(depth);
  return { cx, cy, from: a, inner, outer, to: b };
};

/** The sweep of the ancestors turned to the side, or as a quarter from the corner. */
const shapedSweep = (
  form: FanForm,
  up: Draft[],
  across: boolean
): { up: [number, number]; down: null } => {
  if (form === "corner") {
    return { down: null, up: CORNER_SWEEP };
  }
  const [start, end] = SWEEPS.ancestors.up ?? [0, 0];
  const turn = bestTurn(up, [start, end], across ? 1 / ROOM_SHAPE : ROOM_SHAPE);
  return { down: null, up: [start + turn, end + turn] };
};

/** Each ring of ancestors numbered just before its first field. */
const generationMarks = (
  fields: { draft: Draft; a: number }[],
  cx: number,
  cy: number
): FanPoster["marks"] =>
  [...new Set(fields.map(({ draft }) => draft.depth))]
    .toSorted((one, two) => one - two)
    .map((depth) => {
      const [inner, outer] = fanRing(depth);
      const middle = (inner + outer) / 2;
      const first = Math.min(
        ...fields.filter(({ draft }) => draft.depth === depth).map(({ a }) => a)
      );
      const angle = first - MARK_GAP / middle;
      return {
        label: toRoman(depth),
        x: cx + middle * Math.cos(angle),
        y: cy + middle * Math.sin(angle),
      };
    });

/** The four sides of the ancestors and each child's branch, with how many persons each holds. */
const fanLegend = ({
  segments,
  up,
  branches,
  words,
  name,
}: {
  segments: RingSegment[];
  up: Draft[];
  branches: Map<string, number>;
  words: FanWords;
  name: (personId: string) => string;
}): LegendEntry[] => {
  // Persons, not fields: in families a descendant may stand in two.
  const count = (hue: number) =>
    new Set(
      segments
        .filter((segment) => segment.hue === hue)
        .map((segment) => segment.personId)
    ).size;
  const legend: LegendEntry[] = [];
  for (let side = 0; side < SIDES; side += 1) {
    const grandparent = up.find(
      (draft) => draft.depth === 2 && draft.hue === side
    );
    if (grandparent) {
      legend.push({
        group: side,
        label: words.side(name(grandparent.personId)),
        persons: count(side),
      });
    }
  }
  for (const [child, group] of branches) {
    legend.push({
      group,
      label: words.branch(name(child)),
      persons: count(group),
    });
  }
  return legend;
};

/**
 * The colours of the children's branches, beside the ancestors' four sides
 * the ones after those. Numbered by all the children in `before`, so a
 * child left out changes no colour.
 */
const branchesOf = (
  snapshot: TreeSnapshot,
  before: TreeSnapshot,
  rootId: string,
  withSides: boolean
): Map<string, number> => {
  const first = withSides ? SIDES : 0;
  const shown = new Set(familyOf(snapshot).children.get(rootId));
  return new Map(
    (familyOf(before).children.get(rootId) ?? [])
      .map((child, index) => [child, first + index] as const)
      .filter(([child]) => shown.has(child))
  );
};

export const layoutFanPoster = (
  snapshot: TreeSnapshot,
  rootId: string,
  part: FanPart,
  generations: number,
  words: FanWords,
  /** Children under both parents, partners in the outer part of the ring. */
  families = false,
  form: FanForm = "centred",
  /** The sheet lies across: a turned fan is fitted to a wide room. */
  across = false,
  /** Leave the fields of unknown ancestors empty rather than out. */
  emptyFields = false,
  /** The tree with whom the user left out, by which the colours go. */
  before: TreeSnapshot = snapshot
): FanPoster => {
  const family = familyOf(snapshot);
  const names = namesOf(snapshot, words);
  const drawnAs = fanFormOf(part, form);
  const shaped = SHAPED_FORMS.includes(drawnAs);
  const ancestors = SWEEPS[part].up
    ? ancestorDrafts(rootId, family, generations, shaped)
    : { drafts: [], empty: [] };
  const up = ancestors.drafts;
  const sweep = shaped ? shapedSweep(drawnAs, up, across) : SWEEPS[part];
  const branches = branchesOf(snapshot, before, rootId, sweep.up !== null);
  const down = sweep.down
    ? descendantDrafts(rootId, family, generations, branches, families)
    : [];
  const fields = [...placed(up, sweep.up), ...placed(down, sweep.down)];
  const deepest = Math.max(0, ...fields.map(({ draft }) => draft.depth));
  const [, radius] = fanRing(deepest);
  const gaps = gapsIn(ancestors, sweep.up, emptyFields);
  const drawn: PlacedField[] = [
    ...fields.map(({ draft, a, b }) => ({
      a,
      b,
      band: draft.band,
      depth: draft.depth,
    })),
    ...gaps,
  ];
  const box =
    drawnAs === "centred"
      ? extent(radius, [sweep.up, sweep.down])
      : drawnExtent(drawn);
  const cx = MARGIN - box.left;
  const cy = MARGIN - box.top;
  const align: TitleAlign = shaped
    ? freeSide(drawn, (box.left + box.right) / 2)
    : "middle";

  const segments = fields.map(({ draft, a, b }) => {
    const segment = ringSegment(
      {
        depth: draft.depth,
        from: a,
        hue: draft.hue,
        married: draft.married,
        personId: draft.personId,
        ring: banded(fanRing(draft.depth), draft.band),
        strong: false,
        text: names.full(draft.personId),
        to: b,
        measure: words.width,
        years: words.years(draft.personId),
      },
      cx,
      cy
    );
    const paired = draft.pair ? { ...segment, pair: draft.pair } : segment;
    return draft.quiet ? { ...paired, lines: [], years: null } : paired;
  });

  const marks = part === "ancestors" ? generationMarks(fields, cx, cy) : [];

  const lines = twoLines(names.full(rootId));
  const partnerId = sweep.down ? family.partners.get(rootId)?.[0] : undefined;
  const partner = partnerId ? names.full(partnerId) : null;
  const years = words.years(rootId);
  const widest = Math.max(
    ...lines.map((line) => words.width(line, true)),
    partner ? words.width(`∞ ${partner}`) * PARTNER_SCALE : 0,
    words.width(years) * YEARS_SCALE
  );
  const fontSize = Math.min((2 * DISC * 0.8) / widest, MAX_ROOT_FONT);

  const legend = fanLegend({
    branches: sweep.down ? branches : new Map<string, number>(),
    name: names.full,
    segments,
    up,
    words,
  });

  const shown = new Set([rootId, ...segments.map((s) => s.personId)]);
  if (partnerId) {
    shown.add(partnerId);
  }
  const empty = gaps.map((gap) => sectorOf(gap, cx, cy));
  return {
    align,
    empty,
    marks,
    centre: {
      fontSize,
      lines,
      partner,
      partnerId: partnerId ?? null,
      personId: rootId,
      radius: DISC,
      x: cx,
      y: cy,
      years,
    },
    height: box.bottom - box.top + 2 * MARGIN,
    legend,
    nameSizes: [
      fontSize,
      // Only the names that are drawn count for the paper advice.
      ...segments
        .filter((segment) => segment.lines.length > 0)
        .map((segment) => segment.fontSize),
    ].toSorted((a, b) => a - b),
    segments,
    shown: shown.size,
    width: box.right - box.left + 2 * MARGIN,
  };
};
