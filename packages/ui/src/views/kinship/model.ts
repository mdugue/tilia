import { findAllKinships, findKinship } from "@tilia/core";
import type {
  Kinship,
  KinshipOptions,
  KinshipStep,
  ParentRelation,
  TreeSnapshot,
} from "@tilia/core";

/**
 * A line that passes through one person twice (up to a remote ancestor and
 * back down through a nearer common ancestor) is no relationship of its
 * own: the two branches are not independent.
 */
export const isIndependentLine = (
  kinship: Kinship,
  fromId: string
): boolean => {
  const visited = [fromId, ...kinship.path.map((step) => step.personId)];
  return new Set(visited).size === visited.length;
};

/**
 * Every relationship worth showing, closest first: the closest one (which
 * may be a partnership, an in-law or a step relationship) followed by all
 * distinct blood relationships, e.g. for spouses who are also cousins.
 */
export const collectKinships = (
  snapshot: TreeSnapshot,
  fromId: string,
  toId: string,
  options: KinshipOptions = {}
): Kinship[] => {
  const closest = findKinship(snapshot, fromId, toId, options);
  if (!closest) {
    return [];
  }
  const lineage = findAllKinships(snapshot, fromId, toId, options).filter(
    (kinship) => isIndependentLine(kinship, fromId)
  );
  if (closest.kind === "blood") {
    return lineage.length > 0 ? lineage : [closest];
  }
  return [closest, ...lineage];
};

/** Stable identity of a relationship within one pair of persons. */
export const kinshipKey = (kinship: Kinship): string =>
  [
    kinship.kind,
    kinship.up,
    kinship.down,
    ...kinship.path.map((step) => step.personId),
  ].join(":");

const OPPOSITE: Record<KinshipStep["direction"], KinshipStep["direction"]> = {
  down: "up",
  partner: "partner",
  up: "down",
};

/** The same relationship seen from B: what A is to B. */
export const reverseKinship = (kinship: Kinship, fromId: string): Kinship => {
  const origins = [fromId, ...kinship.path.map((step) => step.personId)];
  const path = kinship.path
    .map((step, index) => ({
      ...step,
      direction: OPPOSITE[step.direction],
      personId: origins[index] ?? fromId,
    }))
    .toReversed();
  return {
    ...kinship,
    down: kinship.up,
    path,
    up: kinship.down,
    viaPartnerOfA: kinship.viaPartnerOfB,
    viaPartnerOfB: kinship.viaPartnerOfA,
  };
};

export interface DiagramRow {
  /** Persons of one generation in path order; neighbours are partners. */
  personIds: string[];
  /** The person whose parent link leads to the row above. */
  lineageId: string;
  /** Relation of that parent link; `null` when unknown. */
  relationUp: ParentRelation | null;
  /** Generations from A up to the top, then down to this row. */
  up: number;
  down: number;
}

/**
 * A relationship as a "V": the common ancestors (or the couple that links
 * two lines) on top, A's line on the left and B's line on the right, both
 * listed from the top down. Either side is empty for direct lines.
 */
export interface PathDiagram {
  top: string[];
  left: DiagramRow[];
  right: DiagramRow[];
}

interface Node {
  personId: string;
  level: number;
  /** The step that arrives at this node; `null` for A. */
  step: KinshipStep | null;
}

const LEVEL_CHANGE: Record<KinshipStep["direction"], number> = {
  down: -1,
  partner: 0,
  up: 1,
};

const toNodes = (kinship: Kinship, fromId: string): Node[] => {
  const nodes: Node[] = [{ level: 0, personId: fromId, step: null }];
  let level = 0;
  for (const step of kinship.path) {
    level += LEVEL_CHANGE[step.direction];
    nodes.push({ level, personId: step.personId, step });
  }
  return nodes;
};

/** Consecutive nodes of one generation (partner hops) form a group. */
const groupByLevel = (nodes: Node[]): Node[][] => {
  const groups: Node[][] = [];
  for (const node of nodes) {
    const current = groups.at(-1);
    if (current && current[0]?.level === node.level) {
      current.push(node);
    } else {
      groups.push([node]);
    }
  }
  return groups;
};

const leftRows = (nodes: Node[], all: Node[]): DiagramRow[] =>
  groupByLevel(nodes)
    .map((group): DiagramRow => {
      const last = group.at(-1);
      const next = last ? all[all.indexOf(last) + 1] : undefined;
      return {
        down: 0,
        lineageId: last?.personId ?? "",
        personIds: group.map((node) => node.personId),
        relationUp: next?.step?.relation ?? null,
        up: last?.level ?? 0,
      };
    })
    .toReversed();

const rightRows = (nodes: Node[], peak: number): DiagramRow[] =>
  groupByLevel(nodes).map((group): DiagramRow => {
    const [first] = group;
    return {
      down: peak - (first?.level ?? 0),
      lineageId: first?.personId ?? "",
      personIds: group.map((node) => node.personId),
      relationUp: first?.step?.relation ?? null,
      up: peak,
    };
  });

export const buildPathDiagram = (
  kinship: Kinship,
  fromId: string
): PathDiagram => {
  const nodes = toNodes(kinship, fromId);
  const peak = Math.max(...nodes.map((node) => node.level));
  const peakStart = nodes.findIndex((node) => node.level === peak);
  const peakEnd = nodes.findLastIndex((node) => node.level === peak);
  const onTop = nodes
    .slice(peakStart, peakEnd + 1)
    .map((node) => node.personId);
  const partners = kinship.commonAncestorIds.filter(
    (personId) => !onTop.includes(personId)
  );
  return {
    left: leftRows(nodes.slice(0, peakStart), nodes),
    right: rightRows(nodes.slice(peakEnd + 1), peak),
    top: [...onTop, ...partners],
  };
};

/**
 * What the person `up` generations above A and `down` below the top is to
 * A, as a kinship `kinshipTerm` understands. `null` where a plain term
 * would mislead (step relationships, A's own generation).
 */
export const rowKinship = (
  kinship: Kinship,
  row: Pick<DiagramRow, "up" | "down">
): Kinship | null => {
  const lineage = kinship.kind === "blood" || kinship.kind === "in-law";
  if (!lineage || (row.up === 0 && row.down === 0)) {
    return null;
  }
  const collateral = row.up > 0 && row.down > 0;
  return {
    ...kinship,
    commonAncestorIds: [],
    down: row.down,
    half: collateral && kinship.half,
    kind: kinship.viaPartnerOfA ? "in-law" : "blood",
    path: [],
    up: row.up,
    viaPartnerOfB: false,
  };
};

/** Civil-law degree: the number of births between the two persons. */
export const civilDegree = (kinship: Kinship): number | null =>
  kinship.kind === "blood" ? kinship.up + kinship.down : null;

const HALF = 0.5;

/**
 * Expected share of common descent (coefficient of relationship): every
 * biological blood line adds (1/2)^(up + down) per common ancestor.
 */
export const relatedness = (kinships: readonly Kinship[]): number => {
  let total = 0;
  for (const kinship of kinships) {
    if (kinship.kind === "blood" && !kinship.nonBiological) {
      const ancestors = Math.max(1, kinship.commonAncestorIds.length);
      total += ancestors * HALF ** (kinship.up + kinship.down);
    }
  }
  return Math.min(1, total);
};

const NON_BIOLOGICAL: ReadonlySet<ParentRelation> = new Set<ParentRelation>([
  "adopted",
  "foster",
  "guardian",
  "step",
]);

/** Links that are marked in the diagram (adoptive, foster, ...). */
export const isMarkedRelation = (
  relation: ParentRelation | null
): relation is ParentRelation =>
  relation !== null && NON_BIOLOGICAL.has(relation);
