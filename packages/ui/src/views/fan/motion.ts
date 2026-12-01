import type { Point } from "./layout";
import type { SceneShape } from "./scene/shape";
import type { ChartScene, SceneLink } from "./scene/types";

const ROOT_SOSA = 1;
const HALF = 2;

export interface Move<Value> {
  from: Value;
  to: Value;
}

/**
 * How a chart gets to the one of another root person: the ancestors both
 * show glide from their old slots to their new ones, lines attached; what
 * is new appears as they arrive.
 */
export interface ChartMotion {
  /** Slots of the new chart whose person stood elsewhere, by Sosa number. */
  nodes: Map<number, Move<SceneShape>>;
  /** Lines of the new chart whose two ends both come along, by id. */
  links: Map<string, Move<Point[]>>;
  /** Slots and lines the old chart did not have. */
  enteringNodes: Set<number>;
  enteringLinks: Set<string>;
}

const generationOf = (sosa: number): number => Math.floor(Math.log2(sosa));

/**
 * The slot below `to` that lies where `sosa` lies below `from`: the same
 * line of fathers and mothers, counted from another person. `null` when
 * `sosa` is no ancestor slot of `from`.
 */
export const graft = (
  sosa: number,
  from: number,
  to: number
): number | null => {
  const depth = generationOf(sosa) - generationOf(from);
  if (depth < 0) {
    return null;
  }
  const span = HALF ** depth;
  const offset = sosa - from * span;
  return offset >= 0 && offset < span ? to * span + offset : null;
};

const firstSlotOf = (scene: ChartScene, personId: string | null): number => {
  let first = 0;
  for (const node of scene.nodes) {
    const earlier = first === 0 || node.sosa < first;
    if (personId !== null && node.personId === personId && earlier) {
      first = node.sosa;
    }
  }
  return first;
};

const rootOf = (scene: ChartScene): string | null =>
  scene.nodes.find((node) => node.sosa === ROOT_SOSA)?.personId ?? null;

/**
 * Where a slot of the new chart is expected in the old one: the new root
 * was an ancestor (its branch becomes the chart), or a descendant (the
 * old chart becomes a branch); otherwise the slots keep their numbers,
 * as the shared ancestors of brothers and sisters do.
 */
const lineage = (
  before: ChartScene,
  after: ChartScene
): ((sosa: number) => number | null) => {
  const oldRoot = rootOf(before);
  const newRoot = rootOf(after);
  if (oldRoot === newRoot) {
    return (sosa) => sosa;
  }
  const up = firstSlotOf(before, newRoot);
  if (up > 0) {
    return (sosa) => graft(sosa, ROOT_SOSA, up);
  }
  const down = firstSlotOf(after, oldRoot);
  if (down > 0) {
    return (sosa) => graft(sosa, down, ROOT_SOSA);
  }
  return (sosa) => sosa;
};

const sameFrame = (before: ChartScene, after: ChartScene): boolean =>
  before.kind === after.kind &&
  before.bounds.minX === after.bounds.minX &&
  before.bounds.minY === after.bounds.minY &&
  before.bounds.width === after.bounds.width &&
  before.bounds.height === after.bounds.height;

const slotsByPerson = (scene: ChartScene): Map<string, number[]> => {
  const slots = new Map<string, number[]>();
  for (const node of scene.nodes.toSorted((a, b) => a.sosa - b.sosa)) {
    if (node.personId !== null) {
      const known = slots.get(node.personId);
      if (known) {
        known.push(node.sosa);
      } else {
        slots.set(node.personId, [node.sosa]);
      }
    }
  }
  return slots;
};

/**
 * For the slots of the new chart, the slot of the old one that showed the
 * same person: first along the lineage, then wherever else they stood
 * (cousins, pedigree collapse). Charts of another kind or size share
 * nothing that could move.
 */
export const counterparts = (
  before: ChartScene,
  after: ChartScene
): Map<number, number> => {
  const pairs = new Map<number, number>();
  if (!sameFrame(before, after)) {
    return pairs;
  }
  const old = new Map(before.nodes.map((node) => [node.sosa, node]));
  const expected = lineage(before, after);
  const taken = new Set<number>();
  for (const node of after.nodes) {
    const at = expected(node.sosa);
    const match = at === null ? undefined : old.get(at);
    if (at !== null && match && match.personId === node.personId) {
      pairs.set(node.sosa, at);
      taken.add(at);
    }
  }
  const elsewhere = slotsByPerson(before);
  for (const node of after.nodes) {
    const candidates =
      node.personId === null || pairs.has(node.sosa)
        ? undefined
        : elsewhere.get(node.personId);
    const free = candidates?.find((sosa) => !taken.has(sosa));
    if (free !== undefined) {
      pairs.set(node.sosa, free);
      taken.add(free);
    }
  }
  return pairs;
};

const sameShape = (a: SceneShape, b: SceneShape): boolean => {
  if (a.kind === "arc" && b.kind === "arc") {
    return (
      a.startAngle === b.startAngle &&
      a.endAngle === b.endAngle &&
      a.innerRadius === b.innerRadius &&
      a.outerRadius === b.outerRadius
    );
  }
  if (a.kind === "box" && b.kind === "box") {
    return (
      a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height
    );
  }
  return false;
};

const parentOf = (sosa: number): number => Math.floor(sosa / HALF);

/** The old line that leads to the same two persons, if both come along. */
const oldLinkOf = (
  link: SceneLink,
  pairs: ReadonlyMap<number, number>,
  oldLinks: ReadonlyMap<number, SceneLink>
): SceneLink | undefined => {
  if (link.toSosa === undefined) {
    return undefined;
  }
  const to = pairs.get(link.toSosa);
  const from = pairs.get(parentOf(link.toSosa));
  return to !== undefined && from === parentOf(to)
    ? oldLinks.get(to)
    : undefined;
};

const linksBySlot = (scene: ChartScene): Map<number, SceneLink> => {
  const links = new Map<number, SceneLink>();
  for (const link of scene.links) {
    if (link.toSosa !== undefined) {
      links.set(link.toSosa, link);
    }
  }
  return links;
};

/** Plans the way from the chart `before` to the chart `after`. */
export const planChartMotion = (
  before: ChartScene,
  after: ChartScene
): ChartMotion => {
  const motion: ChartMotion = {
    enteringLinks: new Set(),
    enteringNodes: new Set(),
    links: new Map(),
    nodes: new Map(),
  };
  const pairs = counterparts(before, after);
  const old = new Map(before.nodes.map((node) => [node.sosa, node]));
  for (const node of after.nodes) {
    const from = old.get(pairs.get(node.sosa) ?? 0);
    if (!from) {
      motion.enteringNodes.add(node.sosa);
    } else if (!sameShape(from.shape, node.shape)) {
      motion.nodes.set(node.sosa, { from: from.shape, to: node.shape });
    }
  }
  const oldLinks = linksBySlot(before);
  const oldPaths = new Map(before.links.map((link) => [link.id, link.d]));
  for (const link of after.links) {
    const from = oldLinkOf(link, pairs, oldLinks);
    if (from?.points && link.points) {
      if (from.d !== link.d) {
        motion.links.set(link.id, { from: from.points, to: link.points });
      }
    } else if (oldPaths.get(link.id) !== link.d) {
      motion.enteringLinks.add(link.id);
    }
  }
  return motion;
};

/** Whether anything would be seen to happen. */
export const isStill = (motion: ChartMotion): boolean =>
  motion.nodes.size === 0 &&
  motion.links.size === 0 &&
  motion.enteringNodes.size === 0 &&
  motion.enteringLinks.size === 0;

export interface Leaving {
  /** Sosa numbers of slots whose person the next chart no longer shows. */
  nodes: ReadonlySet<number>;
  /** Ids of lines that do not come along. */
  links: ReadonlySet<string>;
}

/** What of `before` has no place in `after`: it fades before the rest moves. */
export const leavingOf = (before: ChartScene, after: ChartScene): Leaving => {
  const pairs = counterparts(before, after);
  const kept = new Set(pairs.values());
  const nodes = new Set<number>();
  for (const node of before.nodes) {
    if (!kept.has(node.sosa)) {
      nodes.add(node.sosa);
    }
  }
  const oldLinks = linksBySlot(before);
  const keptLinks = new Set<string>();
  const oldPaths = new Map(before.links.map((link) => [link.id, link.d]));
  for (const link of after.links) {
    const from = oldLinkOf(link, pairs, oldLinks);
    if (from) {
      keptLinks.add(from.id);
    } else if (oldPaths.get(link.id) === link.d) {
      keptLinks.add(link.id);
    }
  }
  const links = new Set<string>();
  for (const link of before.links) {
    if (!keptLinks.has(link.id)) {
      links.add(link.id);
    }
  }
  return { links, nodes };
};

const mix = (from: number, to: number, progress: number): number =>
  from + (to - from) * progress;

/** The outline on its way; shapes of different kinds do not blend. */
export const mixShape = (
  { from, to }: Move<SceneShape>,
  progress: number
): SceneShape => {
  if (from.kind === "arc" && to.kind === "arc") {
    return {
      endAngle: mix(from.endAngle, to.endAngle, progress),
      innerRadius: mix(from.innerRadius, to.innerRadius, progress),
      kind: "arc",
      outerRadius: mix(from.outerRadius, to.outerRadius, progress),
      startAngle: mix(from.startAngle, to.startAngle, progress),
    };
  }
  if (from.kind === "box" && to.kind === "box") {
    return {
      height: mix(from.height, to.height, progress),
      kind: "box",
      width: mix(from.width, to.width, progress),
      x: mix(from.x, to.x, progress),
      y: mix(from.y, to.y, progress),
    };
  }
  return to;
};

export const mixPoints = (
  { from, to }: Move<Point[]>,
  progress: number
): Point[] =>
  to.map((point, index) => {
    const start = from[index] ?? point;
    return {
      x: mix(start.x, point.x, progress),
      y: mix(start.y, point.y, progress),
    };
  });
