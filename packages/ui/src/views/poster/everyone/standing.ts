import type { ChildLink, Groups } from "./groups";
import type { Item } from "./order";

/*
 * What takes a place in a row: partners side by side, a pile of brothers and
 * sisters, or a line on its way to a row further down.
 */

/** Between partners, with room for the year they married. */
const COUPLE_GAP = 15;
/** Between brothers and sisters, and between families. */
const NEAR = 6;
const APART = 10;
/** What a line passing a row keeps clear. */
const PASS_GAP = 5;
/** Left of a pile, for the line its boxes hang from. */
export const RAIL = 4;
/** Where in that room the line runs. */
export const RAIL_AT = 1;
/** A partner who is not the neighbour is joined from this far beside the middle of a box. */
export const ASIDE = 9;

/** Two partners who each have a box. */
export interface Pair {
  first: string;
  second: string;
  union: number;
}

/** A group of partners in its row, or a pile of brothers and sisters. */
export interface Standing extends Item {
  boxes: string[];
  /** Left edge of each box, from the item's. */
  at: number[];
  /** Its boxes stand one under the other. */
  pile: boolean;
  /** No boxes: a line passing the row. */
  passes: boolean;
  pairs: Pair[];
}

const newItem = (rank: number, more: Partial<Standing>): Standing => ({
  at: [],
  boxes: [],
  downs: [],
  flip: null,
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

const pileItem = (boxes: string[], rank: number, boxWidth: number): Standing =>
  newItem(rank, {
    at: boxes.map(() => RAIL),
    boxes,
    pile: true,
    width: RAIL + boxWidth,
  });

/** Partners side by side: room for their year between two who are married. */
const groupItem = (
  boxes: string[],
  rank: number,
  pairs: Pair[],
  boxWidth: number
): Standing => {
  const married = (a: string, b: string) =>
    pairs.some(
      ({ first, second }) =>
        (first === a && second === b) || (first === b && second === a)
    );
  const at: number[] = [];
  let width = 0;
  for (const [index, id] of boxes.entries()) {
    const before = boxes[index - 1];
    if (before !== undefined) {
      width += married(before, id) ? COUPLE_GAP : NEAR;
    }
    at.push(width);
    width += boxWidth;
  }
  const item = newItem(rank, { at, boxes, pairs, width });
  if (boxes.length > 1) {
    item.flip = () => {
      item.at = item.at.map((left) => width - left - boxWidth);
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

/** Whether two partners stand next to each other. */
export const nextTo = (item: Standing, { first, second }: Pair): boolean =>
  Math.abs(item.boxes.indexOf(first) - item.boxes.indexOf(second)) === 1;

/** From where in its item the children of a union hang. */
export const footOf = (
  item: Standing,
  union: number,
  parent: string | undefined,
  boxWidth: number
): number => {
  if (parent === undefined) {
    return 0;
  }
  const pair = item.pairs.find((entry) => entry.union === union);
  if (!pair) {
    return leftOf(item, parent) + boxWidth / 2;
  }
  const a = leftOf(item, pair.first) + boxWidth / 2;
  const b = leftOf(item, pair.second) + boxWidth / 2;
  if (nextTo(item, pair)) {
    return (a + b) / 2;
  }
  // Under the second partner, on the side of the first.
  return b > a ? b - ASIDE : b + ASIDE;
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
  const bySiblings = new Map<string, ChildLink[]>();
  for (const child of links) {
    const [, group] = child.link;
    const alone =
      groups[group]?.boxes.length === 1 &&
      !parents.has(group) &&
      above.get(group) === 1;
    if (alone) {
      const key = `${child.union}:${ranks[group]}`;
      const siblings = bySiblings.get(key) ?? [];
      siblings.push(child);
      bySiblings.set(key, siblings);
    }
  }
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
  { boxWidth, most }: { boxWidth: number; most: number }
): Map<number, Standing> => {
  const items = new Map<number, Standing>();
  for (const pile of pilesOf(groups, links, ranks, most)) {
    const rank = ranks[pile[0]?.link[1] ?? 0] ?? 0;
    const item = pileItem(
      pile.map(({ childId }) => childId),
      rank,
      boxWidth
    );
    for (const { link } of pile) {
      items.set(link[1], item);
    }
  }
  for (const group of part) {
    if (!items.has(group)) {
      const { boxes = [], pairs = [] } = groups.groups[group] ?? {};
      items.set(
        group,
        groupItem([...boxes], ranks[group] ?? 0, pairs, boxWidth)
      );
    }
  }
  return items;
};
