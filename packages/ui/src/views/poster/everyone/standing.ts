import { groupBy } from "../../../lib/group-by";
import type { ChildLink, Groups, Pair } from "./groups";
import type { Item } from "./order";

/*
 * What takes a place in a row: partners side by side, a pile of brothers and
 * sisters, or a line on its way to a row further down.
 */

/** Between brothers and sisters, and between families. */
const NEAR = 6;
const APART = 10;
/** What a line passing a row keeps clear. */
const PASS_GAP = 5;
/** Left of a pile, for the line its boxes hang from. */
export const RAIL = 4;
/** Where in that room the line runs. */
export const RAIL_AT = 1;
/** A partner who is not the neighbour is joined from this far beside the middle of a box, */
const ASIDE = 9;
/** a line further down this much nearer to it, */
const ASIDE_STEP = 2.5;
/** but never from the middle, where the children of the box itself hang. */
const LEAST_ASIDE = 1.5;
/** Children of such partners hang this far from where the line turns up to the box: clear of the bend, and with room to be moved straight. */
const FROM_BEND = 8;

/** Where in its row a box stands: beside its partners, it has a side to them. */
export type Place = "alone" | "first" | "later";

/** How wide a box is, and where in it the person stands whose box it is. */
export interface Widths {
  /** Between partners. */
  coupleGap: number;
  /** The middle of the person, from the box's left edge. */
  headOf: (boxId: string, place: Place) => number;
  widthOf: (boxId: string) => number;
}

/** A pair in its item. */
export interface PlacedPair extends Pair {
  /** Partners who are not neighbours: how many lines of others run between theirs and the row; else null. */
  lane: number | null;
}

/** A group of partners in its row, or a pile of brothers and sisters. */
export interface Standing extends Item {
  boxes: string[];
  /** Left edge of each box, from the item's. */
  at: number[];
  /** The middle of whose box it is, from the item's left edge. */
  heads: number[];
  /** The middle of each box, which holds their partners too. */
  middles: number[];
  /** Its boxes stand one under the other. */
  pile: boolean;
  /** No boxes: a line passing the row. */
  passes: boolean;
  pairs: PlacedPair[];
}

const newItem = (rank: number, more: Partial<Standing>): Standing => ({
  at: [],
  boxes: [],
  downs: [],
  flip: null,
  heads: [],
  middles: [],
  order: 0,
  pairs: [],
  passes: false,
  pile: false,
  rank,
  ups: [],
  width: 0,
  x: 0,
  ...more,
});

export const passingItem = (rank: number): Standing =>
  newItem(rank, { passes: true });

const pileItem = (
  boxes: string[],
  rank: number,
  { headOf, widthOf }: Widths
): Standing =>
  newItem(rank, {
    at: boxes.map(() => RAIL),
    boxes,
    heads: boxes.map((id) => RAIL + headOf(id, "alone")),
    middles: boxes.map((id) => RAIL + widthOf(id) / 2),
    pile: true,
    width: RAIL + Math.max(...boxes.map(widthOf)),
  });

const placeAt = (index: number, count: number): Place => {
  if (count === 1) {
    return "alone";
  }
  return index === 0 ? "first" : "later";
};

/**
 * Gives the lines of partners who are not neighbours a level each where
 * they would lie on each other, the shortest nearest to the row.
 */
const inLanes = (
  boxes: readonly string[],
  pairs: readonly Pair[]
): PlacedPair[] => {
  const spans = pairs.map((pair) => {
    const [from = 0, to = 0] = [pair.first, pair.second]
      .map((id) => boxes.indexOf(id))
      .toSorted((a, b) => a - b);
    return { from, pair, to };
  });
  const placed: { from: number; to: number; pair: PlacedPair }[] = [];
  for (const { from, pair, to } of spans.toSorted(
    (a, b) => a.to - a.from - (b.to - b.from)
  )) {
    const met = placed.filter((other) => other.from < to && from < other.to);
    const lane =
      to - from === 1
        ? null
        : Math.max(-1, ...met.map((other) => other.pair.lane ?? -1)) + 1;
    placed.push({ from, pair: { ...pair, lane }, to });
  }
  return placed.map(({ pair }) => pair);
};

/** Partners side by side, with their own gap between two who are married. */
const groupItem = (
  boxes: string[],
  rank: number,
  pairs: Pair[],
  { coupleGap, headOf, widthOf }: Widths
): Standing => {
  const married = (a: string, b: string) =>
    pairs.some(
      ({ first, second }) =>
        (first === a && second === b) || (first === b && second === a)
    );
  const at: number[] = [];
  const heads: number[] = [];
  const middles: number[] = [];
  let width = 0;
  for (const [index, id] of boxes.entries()) {
    const before = boxes[index - 1];
    if (before !== undefined) {
      width += married(before, id) ? coupleGap : NEAR;
    }
    at.push(width);
    heads.push(width + headOf(id, placeAt(index, boxes.length)));
    middles.push(width + widthOf(id) / 2);
    width += widthOf(id);
  }
  const item = newItem(rank, {
    at,
    boxes,
    heads,
    middles,
    pairs: inLanes(boxes, pairs),
    width,
  });
  if (boxes.length > 1) {
    item.flip = () => {
      item.at = item.at.map(
        (left, index) => width - left - widthOf(boxes[index] ?? "")
      );
      item.heads = item.heads.map((x) => width - x);
      item.middles = item.middles.map((x) => width - x);
      for (const tie of item.ups) {
        tie.lowerAt = width - tie.lowerAt;
      }
      for (const tie of item.downs) {
        tie.upperAt = width - tie.upperAt;
      }
    };
  }
  return item;
};

/** Where a box of an item begins, from the item's left edge. */
export const leftOf = (item: Standing, boxId: string): number =>
  item.at[item.boxes.indexOf(boxId)] ?? 0;

/** The middle of whose box it is, from the item's left edge. */
export const headIn = (item: Standing, boxId: string): number =>
  item.heads[item.boxes.indexOf(boxId)] ?? 0;

/** How far beside the middle of their boxes the line of two partners in `lane` begins and ends. */
export const asideOf = (lane: number): number =>
  Math.max(LEAST_ASIDE, ASIDE - lane * ASIDE_STEP);

/**
 * The partner whose box the children of two who are not neighbours hang
 * near: who has fewer such partners.
 */
export const nearerOf = (
  { pairs }: Standing,
  { first, second }: Pair
): string => {
  const apart = (id: string) =>
    pairs.filter(
      (pair) => pair.lane !== null && (pair.first === id || pair.second === id)
    ).length;
  return apart(first) < apart(second) ? first : second;
};

/** From where in its item the children of a union hang. */
export const footOf = (
  item: Standing,
  union: number,
  parent: string | undefined
): number => {
  if (parent === undefined) {
    return 0;
  }
  const pair = item.pairs.find((entry) => entry.union === union);
  if (!pair) {
    return item.middles[item.boxes.indexOf(parent)] ?? 0;
  }
  const a = headIn(item, pair.first);
  const b = headIn(item, pair.second);
  if (pair.lane === null) {
    return (a + b) / 2;
  }
  // Under one of the two, on the side of the other.
  const [near, far] = nearerOf(item, pair) === pair.first ? [a, b] : [b, a];
  const aside = asideOf(pair.lane) + FROM_BEND;
  return near > far ? near - aside : near + aside;
};

const sharesParents = (a: Standing, b: Standing): boolean => {
  const above = new Set(a.ups.map((tie) => tie.upper));
  return b.ups.some((tie) => above.has(tie.upper));
};

/** The room between two neighbours in a row. */
export const gapOf = (left: Standing, right: Standing): number => {
  if (left.passes || right.passes) {
    return PASS_GAP;
  }
  return sharesParents(left, right) ? NEAR : APART;
};

/** `list` in parts of at most `most`, as even as can be. */
const chunks = <T>(list: readonly T[], most: number): T[][] => {
  const count = Math.ceil(list.length / most);
  const each = Math.ceil(list.length / Math.max(count, 1));
  return Array.from({ length: count }, (_, index) =>
    list.slice(index * each, (index + 1) * each)
  ).filter((part) => part.length > 0);
};

/**
 * The brothers and sisters who may stand one under the other: alone, without
 * children, and joined to nobody but their parents.
 */
const pilesOf = (
  { groups }: Groups,
  links: readonly ChildLink[],
  ranks: readonly number[],
  most: number
): ChildLink[][] => {
  const parents = new Set(links.map(({ link }) => link[0]));
  const above = new Map<number, number>();
  for (const { link } of links) {
    above.set(link[1], (above.get(link[1]) ?? 0) + 1);
  }
  const alone = links.filter(
    ({ link: [, group] }) =>
      groups[group]?.boxes.length === 1 &&
      !parents.has(group) &&
      above.get(group) === 1
  );
  const bySiblings = groupBy(
    alone,
    ({ link, union }) => `${union}:${ranks[link[1]]}`
  );
  return [...bySiblings.values()]
    .flatMap((siblings) => chunks(siblings, most))
    .filter((pile) => pile.length > 1);
};

/** The item every group of `part` stands in. */
export const itemsOf = (
  groups: Groups,
  part: readonly number[],
  links: readonly ChildLink[],
  ranks: readonly number[],
  most: number,
  widths: Widths
): Map<number, Standing> => {
  const items = new Map<number, Standing>();
  for (const pile of pilesOf(groups, links, ranks, most)) {
    const rank = ranks[pile[0]?.link[1] ?? 0] ?? 0;
    const item = pileItem(
      pile.map(({ childId }) => childId),
      rank,
      widths
    );
    for (const { link } of pile) {
      items.set(link[1], item);
    }
  }
  for (const group of part) {
    if (!items.has(group)) {
      const { boxes = [], pairs = [] } = groups.groups[group] ?? {};
      items.set(group, groupItem([...boxes], ranks[group] ?? 0, pairs, widths));
    }
  }
  return items;
};
