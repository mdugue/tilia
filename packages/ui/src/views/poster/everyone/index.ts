import { drawNet } from "./draw";
import type { Net, Sizes } from "./draw";
import type { Groups } from "./groups";
import { hopsOf, unkinked } from "./hops";
import { orderItems } from "./order";
import { placeItems } from "./place";
import { connected, ranksOf } from "./ranks";
import { gapOf, itemsOf } from "./standing";
import type { Standing } from "./standing";

/*
 * Everyone of a tree as one drawing: every person once, every family joined
 * to those it married into, the generations in rows.
 */

const inRows = (items: readonly Standing[]): Standing[][] => {
  const rows: Standing[][] = [];
  for (const item of items) {
    (rows[item.rank] ??= []).push(item);
  }
  return rows.map((row) => row.toSorted((a, b) => a.order - b.order));
};

/** One connected family, laid out. */
const netOf = (
  groups: Groups,
  part: readonly number[],
  ranks: readonly number[],
  sizes: Sizes,
  most: number
): Net => {
  const inPart = new Set(part);
  const links = groups.links.filter(({ link }) => inPart.has(link[0]));
  const items = itemsOf(groups, part, links, ranks, {
    boxWidth: sizes.boxWidth,
    most,
  });
  const lines = hopsOf(links, groups.unions, items, sizes.boxWidth);
  const all = [...new Set(items.values()), ...lines.passing];
  orderItems(all);
  const rows = inRows(all);
  placeItems(rows, gapOf);
  unkinked(lines.bars);
  return drawNet(rows, lines, groups.unions, sizes);
};

/**
 * Everyone in `groups`, each connected family laid out on its own. The
 * generations are worked out once; the layout that comes back takes how many
 * brothers and sisters without a family may stand one under the other.
 */
export const netsOf = (
  groups: Groups,
  sizes: Sizes
): ((most: number) => Net[]) => {
  const links = groups.links.map(({ link }) => link);
  const count = groups.groups.length;
  const parts = connected(count, links);
  const ranks = ranksOf(count, links, parts);
  return (most) => parts.map((part) => netOf(groups, part, ranks, sizes, most));
};
