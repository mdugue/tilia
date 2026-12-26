import { EMPTY } from "../model/types";
import type { GraphModel, GraphUnion } from "../model/types";
import { SIZES } from "./types";
import type { LayoutNode, Size } from "./types";

/*
 * A couple is one block in every tree (ADR 024): the partners stand beside
 * each other, the husband at the left, with their union between them. Every
 * line meets the box it belongs to in the middle, and children leave from
 * the union. So it looks the same among the relatives, the ancestors and
 * everybody.
 */

/** Between two partners: the union with a hair of its line on either side. */
const SEAM = 52;
/** From somebody to the union below them, whose other partner is unknown. */
const FOOT = 8;

export interface Stack {
  /** Persons and empty places from left to right. */
  ids: string[];
  /** The union between each of them and the next one. */
  unions: string[];
  /** The union below somebody whose partner is not known. */
  feet: ReadonlyMap<string, string>;
}

/** Partners beside each other, before anything hangs below them. */
type Row = Omit<Stack, "feet">;

/** How the nodes of a model hang together, looked up once. */
interface Ties {
  model: GraphModel;
  ranks: ReadonlyMap<string, number>;
  /** Who a union joins: persons, then the places of missing partners. */
  members: ReadonlyMap<string, readonly string[]>;
  unionsOf: ReadonlyMap<string, readonly GraphUnion[]>;
  men: ReadonlySet<string>;
  women: ReadonlySet<string>;
  focus: string | undefined;
}

const pushTo = <T>(map: Map<string, T[]>, key: string, value: T): void => {
  const known = map.get(key);
  if (known) {
    known.push(value);
  } else {
    map.set(key, [value]);
  }
};

const tiesOf = (model: GraphModel): Ties => {
  const unions = new Map(model.unions.map((union) => [union.id, union]));
  const members = new Map<string, string[]>();
  const unionsOf = new Map<string, GraphUnion[]>();
  for (const { source, target } of model.edges) {
    const union = unions.get(target);
    if (union) {
      pushTo(members, target, source);
      pushTo(unionsOf, source, union);
    }
  }
  const allOf = (which: "F" | "M"): ReadonlySet<string> =>
    new Set(
      model.persons.filter(({ sex }) => sex === which).map(({ id }) => id)
    );
  return {
    focus: model.persons.find(({ isFocus }) => isFocus)?.id,
    members,
    men: allOf("M"),
    model,
    ranks: new Map(
      [...model.persons, ...(model.slots ?? EMPTY)].map(({ id, rank }) => [
        id,
        rank,
      ])
    ),
    unionsOf,
    women: allOf("F"),
  };
};

/**
 * The husband at the left, whoever the tree is built around, so that a couple
 * never changes sides; the place of a missing partner is where they would
 * stand. Else they stay in the order they were entered in.
 */
const inOrder = (
  { men, women }: Ties,
  a: string,
  b: string
): [string, string] => {
  const isSwapped =
    (men.has(b) && !men.has(a)) || (women.has(a) && !women.has(b));
  return isSwapped ? [b, a] : [a, b];
};

interface Joined {
  /** The other partner. */
  id: string;
  union: string;
}

/** Another marriage of somebody in a couple, if it has room beside them. */
const furtherOf = (
  ties: Ties,
  hub: string,
  union: string,
  home: ReadonlyMap<string, Row>
): Joined | null => {
  const [next, ...more] = (ties.unionsOf.get(hub) ?? EMPTY).filter(
    ({ id, pending }) => id !== union && pending !== true
  );
  const id = ties.members.get(next?.id ?? "")?.find((other) => other !== hub);
  const isFree =
    id !== undefined &&
    !home.has(id) &&
    ties.ranks.get(id) === ties.ranks.get(hub) &&
    ties.unionsOf.get(id)?.length === 1;
  return next && more.length === 0 && isFree ? { id, union: next.id } : null;
};

/** Whether the first of two unions of somebody comes before the second. */
const isEarlier = (
  ties: Ties,
  hub: string,
  first: string,
  second: string
): boolean => {
  const own = (ties.unionsOf.get(hub) ?? EMPTY).map(({ id }) => id);
  return own.indexOf(first) < own.indexOf(second);
};

/** A couple as a row; who was married twice stands between the two. */
const stackAt = (
  ties: Ties,
  { id: union }: GraphUnion,
  home: ReadonlyMap<string, Row>
): Row | null => {
  const [first, second, ...more] = ties.members.get(union) ?? EMPTY;
  if (first === undefined || second === undefined || more.length > 0) {
    return null;
  }
  const fits =
    !(home.has(first) || home.has(second)) &&
    ties.ranks.get(first) === ties.ranks.get(second);
  if (!fits) {
    return null;
  }
  const [left, right] = inOrder(ties, first, second);
  const before = furtherOf(ties, left, union, home);
  const after = furtherOf(ties, right, union, home);
  if (before && after && before.id !== after.id) {
    return {
      ids: [before.id, left, right, after.id],
      unions: [before.union, union, after.union],
    };
  }
  const further = before ?? after;
  if (!further) {
    return { ids: [left, right], unions: [union] };
  }
  const [hub, partner] = before ? [left, right] : [right, left];
  // The first marriage at the left of the second.
  return isEarlier(ties, hub, union, further.union)
    ? { ids: [partner, hub, further.id], unions: [union, further.union] }
    : { ids: [further.id, hub, partner], unions: [further.union, union] };
};

/** The row with one more at the end `hub` stands at, if they stand at one. */
const joinedAt = (row: Row, hub: string, { id, union }: Joined): boolean => {
  if (row.ids.at(-1) === hub) {
    row.ids.push(id);
    row.unions.push(union);
    return true;
  }
  if (row.ids[0] === hub) {
    row.ids.unshift(id);
    row.unions.unshift(union);
    return true;
  }
  return false;
};

/**
 * A partner who would be new stands at the far side of whom they join; `null`
 * where that side is taken by another marriage.
 */
const withPlace = (
  { members }: Ties,
  union: string,
  home: ReadonlyMap<string, Row>
): Row | null => {
  const [hub, place] = members.get(union) ?? EMPTY;
  if (hub === undefined || place === undefined || home.has(place)) {
    return null;
  }
  const row = home.get(hub) ?? { ids: [hub], unions: [] };
  return joinedAt(row, hub, { id: place, union }) ? row : null;
};

/** The union below everybody who is the only partner known in one. */
const feetOf = (
  { members, model }: Ties,
  placed: ReadonlySet<string>
): ReadonlyMap<string, string> => {
  const feet = new Map<string, string>();
  for (const { id } of model.unions) {
    const [only, ...others] = members.get(id) ?? EMPTY;
    const isLone = only !== undefined && others.length === 0;
    if (isLone && !placed.has(id) && !feet.has(only)) {
      feet.set(only, id);
    }
  }
  return feet;
};

/**
 * Every person and empty place of a model in the block it stands in, alone
 * or with its partners. A union that is in none stays a node of its own: a
 * third marriage, or partners of different generations.
 */
const build = (model: GraphModel): Stack[] => {
  const ties = tiesOf(model);
  const home = new Map<string, Row>();
  const placed = new Set<string>();
  const rows = new Set<Row>();
  const add = (row: Row): void => {
    rows.add(row);
    for (const id of row.ids) {
      home.set(id, row);
    }
    for (const id of row.unions) {
      placed.add(id);
    }
  };
  // Those of the person the tree is built around choose first.
  const first = ties.unionsOf.get(ties.focus ?? "") ?? EMPTY;
  const inTurn = [...new Set([...first, ...model.unions])];
  for (const union of inTurn.filter(({ pending }) => pending !== true)) {
    const row = placed.has(union.id) ? null : stackAt(ties, union, home);
    if (row) {
      add(row);
    }
  }
  for (const { id } of inTurn.filter(({ pending }) => pending)) {
    const row = withPlace(ties, id, home);
    if (row) {
      add(row);
    }
  }
  for (const id of ties.ranks.keys()) {
    if (!home.has(id)) {
      add({ ids: [id], unions: [] });
    }
  }
  const feet = feetOf(ties, placed);
  return [...rows].map((row) => ({
    ...row,
    feet: new Map(
      row.ids.flatMap((id) => {
        const union = feet.get(id);
        return union === undefined ? [] : [[id, union] as const];
      })
    ),
  }));
};

/** A block with its measures; places are from its own corner. */
export interface Block extends Stack, Size {
  /** Its first member stands for it. */
  id: string;
  nodes: LayoutNode[];
  /** The middle of each member and union, where its lines come and go. */
  middles: ReadonlyMap<string, number>;
}

const sizesOf = (model: GraphModel): ReadonlyMap<string, Size> =>
  new Map<string, Size>([
    ...model.persons.map(({ id }) => [id, SIZES.person] as const),
    ...(model.slots ?? EMPTY).map(({ id }) => [id, SIZES.slot] as const),
    ...model.unions.map(
      ({ id, pending }) =>
        [id, pending === true ? SIZES.joint : SIZES.union] as const
    ),
  ]);

/** Everybody of a block in one line, each union between or below them. */
export const measured = (stack: Stack, sizeOf: (id: string) => Size): Block => {
  const { feet, ids, unions } = stack;
  const line = Math.max(...ids.map((id) => sizeOf(id).height));
  const nodes: LayoutNode[] = [];
  let height = line;
  let x = 0;
  for (const [index, id] of ids.entries()) {
    const size = sizeOf(id);
    const y = (line - size.height) / 2;
    const foot = feet.get(id);
    nodes.push({ ...size, hasFoot: foot !== undefined, id, x, y });
    if (foot !== undefined) {
      const rings = sizeOf(foot);
      nodes.push({
        ...rings,
        id: foot,
        x: x + (size.width - rings.width) / 2,
        y: y + size.height + FOOT,
      });
      height = Math.max(height, y + size.height + FOOT + rings.height);
    }
    x += size.width;
    const union = unions[index];
    if (union === undefined) {
      // Two empty places: nobody is known who could be joined.
      x += index < ids.length - 1 ? SEAM : 0;
    } else {
      const rings = sizeOf(union);
      nodes.push({
        ...rings,
        id: union,
        x: x + (SEAM - rings.width) / 2,
        y: (line - rings.height) / 2,
      });
      x += SEAM;
    }
  }
  return {
    ...stack,
    height,
    id: ids[0] ?? "",
    middles: new Map(nodes.map((node) => [node.id, node.x + node.width / 2])),
    nodes,
    width: x,
  };
};

const known = new WeakMap<GraphModel, readonly Block[]>();

/** The blocks of a model, in no particular order. */
export const blocksOf = (model: GraphModel): readonly Block[] => {
  const before = known.get(model);
  if (before) {
    return before;
  }
  const sizes = sizesOf(model);
  const sizeOf = (id: string): Size => sizes.get(id) ?? SIZES.person;
  const blocks = build(model).map((stack) => measured(stack, sizeOf));
  known.set(model, blocks);
  return blocks;
};

/** The unions that have their place in a block. */
export const seamsOf = (model: GraphModel): ReadonlySet<string> =>
  new Set(
    blocksOf(model).flatMap(({ feet, unions }) => [...unions, ...feet.values()])
  );
