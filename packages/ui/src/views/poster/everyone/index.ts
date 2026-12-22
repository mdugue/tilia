import { drawNet } from "./draw";
import type { Net } from "./draw";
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

/** The measures of the boxes and the room around them, in mm. */
export interface NetMeasures {
  boxWidth: number;
  heightOf: (boxId: string) => number;
  /** Room between two generations, at least. */
  rowGap: number;
  /** At most this many brothers and sisters without a family of their own stand one under the other. */
  most: number;
}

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
  measures: NetMeasures
): Net => {
  const inPart = new Set(part);
  const links = groups.links.filter(({ link }) => inPart.has(link[0]));
  const items = itemsOf(groups, part, links, ranks, measures);
  const lines = hopsOf(links, groups.unions, items, measures.boxWidth);
  const all = [...new Set(items.values()), ...lines.passing];
  orderItems(all);
  const rows = inRows(all);
  placeItems(rows, gapOf);
  unkinked(lines.bars);
  return drawNet(rows, lines, groups.unions, measures);
};

/**
 * Everyone in `groups`, each connected family laid out on its own: called
 * with the height of a pile, since the generations do not depend on it.
 */
export const netsOf = (
  groups: Groups,
  measures: Omit<NetMeasures, "most">
): ((most: number) => Net[]) => {
  const links = groups.links.map(({ link }) => link);
  const count = groups.groups.length;
  const ranks = ranksOf(count, links);
  const parts = connected(count, links);
  return (most) =>
    parts.map((part) => netOf(groups, part, ranks, { ...measures, most }));
};
