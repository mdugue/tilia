import { EMPTY } from "../model/types";
import type { GraphModel, GraphUnion } from "../model/types";
import { SIZES } from "./types";
import type { LayoutNode, Point, Size } from "./types";

/*
 * A couple is one block in every tree (ADR 024): the partners stand under
 * each other with their union as the seam between them. That way a couple
 * takes the width of one person, their children hang on both of them, and it
 * looks the same among the relatives, the ancestors and everybody.
 */

/** Between two partners: the union with a hair of its line on either side. */
export const SEAM = 30;
/** Between the block and a line that passes it, and between two of those. */
export const LANE = 14;

export interface Stack {
  /** Persons and empty places from top to bottom. */
  ids: string[];
  /**
   * The unions, each under the member with the same index: the seam to the
   * next one, or at the foot where only one partner is known.
   */
  unions: string[];
}

/** How the nodes of a model hang together, looked up once. */
interface Ties {
  model: GraphModel;
  ranks: ReadonlyMap<string, number>;
  /** Who a union joins: persons, then the places of missing partners. */
  members: ReadonlyMap<string, readonly string[]>;
  unionsOf: ReadonlyMap<string, readonly GraphUnion[]>;
  hasParents: ReadonlySet<string>;
  /** The straight line up from the person the tree is built around. */
  ancestors: ReadonlySet<string>;
  men: ReadonlySet<string>;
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

const ancestorsIn = (
  focus: string | undefined,
  parentsOf: ReadonlyMap<string, readonly string[]>
): Set<string> => {
  const line = new Set(focus === undefined ? [] : [focus]);
  // The line grows while it is walked; the iterator picks that up.
  for (const id of line) {
    for (const parent of parentsOf.get(id) ?? EMPTY) {
      line.add(parent);
    }
  }
  return line;
};

const tiesOf = (model: GraphModel): Ties => {
  const unions = new Map(model.unions.map((union) => [union.id, union]));
  const members = new Map<string, string[]>();
  const unionsOf = new Map<string, GraphUnion[]>();
  const parentsOf = new Map<string, string[]>();
  const hasParents = new Set<string>();
  for (const { source, target } of model.edges) {
    const union = unions.get(target);
    if (union) {
      pushTo(members, target, source);
      pushTo(unionsOf, source, union);
    } else {
      hasParents.add(target);
    }
  }
  for (const { source, target } of model.edges) {
    for (const parent of unions.has(target)
      ? EMPTY
      : (members.get(source) ?? EMPTY)) {
      pushTo(parentsOf, target, parent);
    }
  }
  const focus = model.persons.find(({ isFocus }) => isFocus)?.id;
  return {
    ancestors: ancestorsIn(focus, parentsOf),
    focus,
    hasParents,
    members,
    men: new Set(
      model.persons.filter(({ sex }) => sex === "M").map(({ id }) => id)
    ),
    model,
    ranks: new Map(
      [...model.persons, ...(model.slots ?? EMPTY)].map(({ id, rank }) => [
        id,
        rank,
      ])
    ),
    unionsOf,
  };
};

/**
 * Whoever the tree came along by stands on top: its person, an ancestor, a
 * child whose parents are there. Of two ancestors it is the father.
 */
const weightOf = (ties: Ties, id: string): number => {
  if (id === ties.focus) {
    return 3;
  }
  if (ties.ancestors.has(id)) {
    return 2;
  }
  return ties.hasParents.has(id) ? 1 : 0;
};

const inOrder = (ties: Ties, [a, b]: readonly [string, string]): string[] => {
  const isSwapped =
    weightOf(ties, b) - weightOf(ties, a) ||
    Number(ties.men.has(b)) - Number(ties.men.has(a));
  return isSwapped > 0 ? [b, a] : [a, b];
};

/**
 * A second marriage: the one who is in both stands between the two. The place
 * of a further partner moves nobody: it stays outside.
 */
const extended = (
  ties: Ties,
  [first, second]: readonly string[],
  union: GraphUnion,
  taken: ReadonlySet<string>
): Stack | null => {
  if (first === undefined || second === undefined) {
    return null;
  }
  for (const [hub, partner] of [
    [first, second],
    [second, first],
  ] as const) {
    const more = (ties.unionsOf.get(hub) ?? EMPTY).filter(
      ({ id }) => id !== union.id
    );
    const [next] = more;
    const other = ties.members.get(next?.id ?? "")?.find((id) => id !== hub);
    const isFree =
      other !== undefined &&
      !taken.has(other) &&
      ties.ranks.get(other) === ties.ranks.get(hub) &&
      ties.unionsOf.get(other)?.length === 1;
    if (next && !next.pending && more.length === 1 && isFree) {
      const own = ties.unionsOf.get(hub) ?? EMPTY;
      // The first marriage above the second.
      return own[0]?.id === union.id
        ? { ids: [partner, hub, other], unions: [union.id, next.id] }
        : { ids: [other, hub, partner], unions: [next.id, union.id] };
    }
  }
  return null;
};

const stackAt = (
  ties: Ties,
  union: GraphUnion,
  taken: ReadonlySet<string>
): Stack | null => {
  const [first, second, ...more] = ties.members.get(union.id) ?? EMPTY;
  if (first === undefined || second === undefined || more.length > 0) {
    return null;
  }
  const fits =
    !(taken.has(first) || taken.has(second)) &&
    ties.ranks.get(first) === ties.ranks.get(second);
  if (!fits) {
    return null;
  }
  const ids = inOrder(ties, [first, second]);
  return extended(ties, ids, union, taken) ?? { ids, unions: [union.id] };
};

/**
 * Every person and empty place of a model in the block it stands in, alone
 * or with its partners. A union that is in none stays a node of its own: a
 * third marriage, or partners of different generations.
 */
const build = (model: GraphModel): Stack[] => {
  const ties = tiesOf(model);
  const taken = new Set<string>();
  const placed = new Set<string>();
  const stacks: Stack[] = [];
  const add = (stack: Stack): void => {
    stacks.push(stack);
    for (const id of stack.ids) {
      taken.add(id);
    }
    for (const id of stack.unions) {
      placed.add(id);
    }
  };
  // Those of the person the tree is built around choose first.
  const first = ties.unionsOf.get(ties.focus ?? "") ?? EMPTY;
  for (const union of new Set([...first, ...model.unions])) {
    const stack = placed.has(union.id) ? null : stackAt(ties, union, taken);
    if (stack) {
      add(stack);
    }
  }
  for (const id of ties.ranks.keys()) {
    if (!taken.has(id)) {
      add({ ids: [id], unions: [] });
    }
  }
  // Where only one partner is known, the union stands under them.
  const ofLast = new Map(stacks.map((stack) => [stack.ids.at(-1), stack]));
  for (const { id } of model.unions) {
    const [only, ...others] = ties.members.get(id) ?? EMPTY;
    const stack = others.length === 0 ? ofLast.get(only) : undefined;
    if (stack && !placed.has(id) && stack.unions.length < stack.ids.length) {
      stack.unions.push(id);
      placed.add(id);
    }
  }
  return stacks;
};

/** The unions that only join somebody and an empty place. */
const pendingOf = (model: GraphModel): Aside[] =>
  model.unions
    .filter(({ pending }) => pending)
    .flatMap(({ id, partnerIds: [person] }) => {
      const place = model.edges.find(
        ({ source, target }) => target === id && source !== person
      )?.source;
      const isLeft = model.edges.some(({ source }) => source === id);
      return person !== undefined && place !== undefined && !isLeft
        ? [{ person, place, union: id }]
        : [];
    });

/** Where a line enters or leaves a block, and its way through its margin. */
interface Gate {
  /** From the left edge of the block, where the layout has its port. */
  x: number;
  /**
   * The points between the block's edge and the member, from the outside, to
   * its middle: under a box, and as far as the dot it is from afar.
   */
  way: Point[];
  /**
   * The lane a line from above turns into. Its port is in the middle all the
   * same, so that a couple stands between the parents of both.
   */
  lane?: number;
}

/** A block with its measures; places are from its own corner. */
export interface Block extends Stack, Size {
  /** Its first member stands for it. */
  id: string;
  nodes: LayoutNode[];
  /** Where a line from above reaches each member. */
  entries: ReadonlyMap<string, Gate>;
  /** Where the lines down from each member and union leave. */
  exits: ReadonlyMap<string, Gate>;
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

/** A stack with every member, seam and lane at its place. */
export const measured = (
  stack: Stack,
  sizeOf: (id: string) => Size,
  entering: ReadonlySet<string>,
  leaving: ReadonlySet<string>
): Block => {
  const { ids, unions } = stack;
  const { width } = SIZES.person;
  // Lines up from those further down pass at the right, lines down from
  // those further up at the left: each has a lane of its own.
  const up = ids.slice(1).filter((id) => entering.has(id));
  const foot = unions.at(-1) ?? ids.at(-1);
  const down = [...ids, ...unions].filter(
    (id) => leaving.has(id) && id !== foot
  );
  const left = down.length * LANE;
  const nodes: LayoutNode[] = [];
  let y = 0;
  for (const [index, id] of ids.entries()) {
    const size = sizeOf(id);
    nodes.push({
      ...size,
      among: { over: index > 0, under: index < ids.length - 1 },
      id,
      x: left,
      y,
    });
    y += size.height;
    const union = unions[index];
    if (union !== undefined) {
      const rings = sizeOf(union);
      nodes.push({
        ...rings,
        id: union,
        isPassed: index < unions.length - 1,
        x: left + (width - rings.width) / 2,
        y: y + (SEAM - rings.height) / 2,
      });
      y += index < ids.length - 1 ? SEAM : (SEAM + rings.height) / 2;
    }
  }
  const height = y;
  const seam = nodes.find(({ id }) => id === unions.at(-1));
  if (seam) {
    seam.drop = height - seam.y - seam.height;
  }
  const middle = left + width / 2;
  const at = new Map(nodes.map((node) => [node.id, node]));
  const entries = new Map<string, Gate>();
  const [top] = ids;
  if (top !== undefined) {
    entries.set(top, { way: [], x: middle });
  }
  for (const [index, id] of up.entries()) {
    const box = at.get(id);
    if (box) {
      const x = left + width + (index + 1) * LANE;
      const level = box.y + box.height / 2;
      entries.set(id, {
        lane: x,
        way: [
          { x, y: level },
          { x: middle, y: level },
        ],
        x: middle,
      });
    }
  }
  const exits = new Map<string, Gate>();
  if (foot !== undefined) {
    // Out of the middle of a union that stands at the foot.
    const isLowest = seam !== undefined && unions.length === ids.length;
    const start = isLowest ? seam.y + seam.height / 2 : height;
    exits.set(foot, { way: [{ x: middle, y: start }], x: middle });
  }
  const highest = down.toSorted(
    (a, b) => (at.get(a)?.y ?? 0) - (at.get(b)?.y ?? 0)
  );
  for (const [index, id] of highest.entries()) {
    const box = at.get(id);
    if (box) {
      const x = index * LANE;
      const level = box.y + box.height / 2;
      exits.set(id, {
        way: [
          { x, y: level },
          { x: middle, y: level },
        ],
        x,
      });
    }
  }
  return {
    entries,
    exits,
    height,
    id: top ?? "",
    ids,
    nodes,
    unions,
    width: left + width + up.length * LANE,
  };
};

/** The place of a further partner, beside the person who has one already. */
export interface Aside {
  person: string;
  place: string;
  union: string;
}

const known = new WeakMap<GraphModel, Block[]>();

/**
 * A union that is not recorded yet and has no place in a block: its partner
 * would stand beside the person, on a line of their own.
 */
export const asidesOf = (model: GraphModel): Aside[] => {
  const seams = new Set(blocksOf(model).flatMap(({ unions }) => unions));
  return pendingOf(model).filter(({ union }) => !seams.has(union));
};

/** The blocks of a model, in no particular order. */
export const blocksOf = (model: GraphModel): readonly Block[] => {
  const before = known.get(model);
  if (before) {
    return before;
  }
  const stacks = build(model);
  const home = new Map(
    stacks.flatMap((stack) =>
      [...stack.ids, ...stack.unions].map((id) => [id, stack] as const)
    )
  );
  const asides = new Set(pendingOf(model).map(({ union }) => union));
  const outside = model.edges.filter(
    ({ source, target }) =>
      !asides.has(target) &&
      (home.get(source) === undefined || home.get(source) !== home.get(target))
  );
  const entering = new Set(outside.map(({ target }) => target));
  const leaving = new Set(outside.map(({ source }) => source));
  const sizes = sizesOf(model);
  const sizeOf = (id: string): Size => sizes.get(id) ?? SIZES.person;
  const blocks = stacks.map((stack) =>
    measured(stack, sizeOf, entering, leaving)
  );
  known.set(model, blocks);
  return blocks;
};
