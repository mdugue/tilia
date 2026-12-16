import type { TreeSnapshot } from "@urahn/core";

import { OTHER } from "./colours";
import type { LegendEntry } from "./colours";
import type { Measure } from "./metrics";
import { familyOf, fieldsBelow, namesOf, ringSegment, twoLines } from "./rings";
import type { NameWords, RingSegment } from "./rings";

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
/** Grandparents give the four sides of the ancestors their colours. */
const SIDES = 4;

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
  centre: FanCentre;
  legend: LegendEntry[];
  width: number;
  height: number;
  shown: number;
  nameSizes: number[];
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
}

/** A partner beside a descendant leaves this share of the ring free towards the middle. */
const PARTNER_INSET = 0.24;
/** In families, the descendant takes the inner share of the ring, partners the outer. */
const FAMILY_SPLIT = 0.56;

const ancestorDrafts = (
  rootId: string,
  family: ReturnType<typeof familyOf>,
  generations: number
): Draft[] => {
  const drafts: Draft[] = [];
  const visit = (id: string, sosa: number, depth: number): void => {
    if (depth >= generations) {
      return;
    }
    if (depth > 0) {
      const first = 2 ** depth;
      const index = sosa - first;
      const side = depth >= 2 ? Math.floor(index / 2 ** (depth - 2)) : OTHER;
      drafts.push({
        depth,
        from: index / first,
        hue: side,
        married: false,
        personId: id,
        to: (index + 1) / first,
      });
    }
    const father = family.father.get(id);
    const mother = family.mother.get(id);
    if (father) {
      visit(father, sosa * 2, depth + 1);
    }
    if (mother) {
      visit(mother, sosa * 2 + 1, depth + 1);
    }
  };
  visit(rootId, 1, 0);
  return drafts;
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
  const otherParent = (kid: string, parent: string) =>
    [family.father.get(kid), family.mother.get(kid)].find(
      (other) => other !== undefined && other !== parent
    );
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
      return other === undefined || !withPartner.has(other);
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
        new Set()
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

/** The corners of what a sweep covers, to size the sheet. */
const extent = (
  radius: number,
  sweeps: ([number, number] | null)[]
): { left: number; right: number; top: number; bottom: number } => {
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

export const layoutFanPoster = (
  snapshot: TreeSnapshot,
  rootId: string,
  part: FanPart,
  generations: number,
  words: FanWords,
  /** Children under both parents, partners in the outer part of the ring. */
  families = false
): FanPoster => {
  const family = familyOf(snapshot);
  const names = namesOf(snapshot, words);
  const sweep = SWEEPS[part];
  const up = sweep.up ? ancestorDrafts(rootId, family, generations) : [];
  const children = family.children.get(rootId) ?? [];
  // Beside the ancestors' four sides the branches take the other colours.
  const firstBranch = sweep.up ? SIDES : 0;
  const branches = new Map(
    children.map((child, index) => [child, firstBranch + index] as const)
  );
  const down = sweep.down
    ? descendantDrafts(rootId, family, generations, branches, families)
    : [];
  const deepest = Math.max(
    0,
    ...up.map((draft) => draft.depth),
    ...down.map((draft) => draft.depth)
  );
  const [, radius] = fanRing(deepest);
  const box = extent(radius, [sweep.up, sweep.down]);
  const cx = MARGIN - box.left;
  const cy = MARGIN - box.top;

  const place = (draft: Draft, [start, end]: [number, number]) => {
    const a = start + (end - start) * draft.from;
    const b = start + (end - start) * draft.to;
    const segment = ringSegment(
      {
        depth: draft.depth,
        from: Math.min(a, b),
        hue: draft.hue,
        married: draft.married,
        personId: draft.personId,
        ring: banded(fanRing(draft.depth), draft.band),
        strong: false,
        text: names.full(draft.personId),
        to: Math.max(a, b),
        measure: words.width,
        years: words.years(draft.personId),
      },
      cx,
      cy
    );
    return draft.quiet ? { ...segment, lines: [], years: null } : segment;
  };
  const segments = [
    ...(sweep.up ? up.map((draft) => place(draft, sweep.up ?? [0, 0])) : []),
    ...(sweep.down
      ? down.map((draft) => place(draft, sweep.down ?? [0, 0]))
      : []),
  ];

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

  const legend: LegendEntry[] = [];
  // Persons, not fields: in families a descendant may stand in two.
  const count = (hue: number) =>
    new Set(
      segments
        .filter((segment) => segment.hue === hue)
        .map((segment) => segment.personId)
    ).size;
  if (sweep.up) {
    for (let side = 0; side < SIDES; side += 1) {
      const grandparent = up.find(
        (draft) => draft.depth === 2 && draft.hue === side
      );
      if (grandparent) {
        legend.push({
          group: side,
          label: words.side(names.full(grandparent.personId)),
          persons: count(side),
        });
      }
    }
  }
  if (sweep.down) {
    for (const [child, group] of branches) {
      legend.push({
        group,
        label: words.branch(names.full(child)),
        persons: count(group),
      });
    }
  }

  const shown = new Set([rootId, ...segments.map((s) => s.personId)]);
  if (partnerId) {
    shown.add(partnerId);
  }
  return {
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
