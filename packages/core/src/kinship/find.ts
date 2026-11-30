import type { ParentRelation } from "../schema";
import { parentsOf, partnersOf } from "../snapshot/selectors";
import type { TreeSnapshot } from "../snapshot/types";
import { ancestorLevels, isBiological } from "./graph";
import type { Level } from "./graph";
import type { Kinship, KinshipOptions, KinshipStep } from "./types";

/** Safety valve for extremely endogamous data. */
const MAX_RELATIONSHIPS = 2000;

interface SearchContext {
  snapshot: TreeSnapshot;
  /** Memoised upward walks, shared by the blood and in-law searches. */
  levelsOf: (personId: string) => Level[];
}

const createContext = (
  snapshot: TreeSnapshot,
  options: KinshipOptions
): SearchContext => {
  const cache = new Map<string, Level[]>();
  return {
    levelsOf: (personId) => {
      let levels = cache.get(personId);
      if (!levels) {
        levels = ancestorLevels(snapshot, personId, options);
        cache.set(personId, levels);
      }
      return levels;
    },
    snapshot,
  };
};

/**
 * One relationship candidate: a pair of generation distances plus the two
 * different children of the apex through which A and B descend. All common
 * ancestors sharing that pair of children form the apex (usually a couple).
 */
interface Apex {
  up: number;
  down: number;
  viaA: string | null;
  viaB: string | null;
  ancestorIds: string[];
}

const depthIndex = (levels: Level[]): Map<string, number[]> => {
  const index = new Map<string, number[]>();
  for (const [depth, level] of levels.entries()) {
    for (const personId of level.keys()) {
      const list = index.get(personId);
      if (list) {
        list.push(depth);
      } else {
        index.set(personId, [depth]);
      }
    }
  }
  return index;
};

const addToApex = (
  groups: Map<string, Apex>,
  apex: Omit<Apex, "ancestorIds">,
  ancestorId: string
): void => {
  const key = `${apex.up}:${apex.down}:${apex.viaA}:${apex.viaB}`;
  const existing = groups.get(key);
  if (existing) {
    existing.ancestorIds.push(ancestorId);
  } else if (groups.size < MAX_RELATIONSHIPS) {
    groups.set(key, { ...apex, ancestorIds: [ancestorId] });
  }
};

/**
 * Registers `ancestorId` as apex for every pair of DIFFERENT children below
 * it. If A and B reach the ancestor only through the same child, that child
 * is itself a common ancestor and the relationship is found there instead —
 * this is what makes the ancestor a *lowest* common ancestor.
 */
const addCollateral = (
  groups: Map<string, Apex>,
  ancestorId: string,
  depths: { up: number; down: number },
  vias: { a: Set<string>; b: Set<string> }
): void => {
  for (const viaA of vias.a) {
    for (const viaB of vias.b) {
      if (viaA !== viaB) {
        addToApex(groups, { ...depths, viaA, viaB }, ancestorId);
      }
    }
  }
};

const addCommonAncestor = (
  groups: Map<string, Apex>,
  ancestorId: string,
  depths: { up: number; down: number },
  vias: { a: Set<string>; b: Set<string> }
): void => {
  if (depths.up === 0 && depths.down === 0) {
    return;
  }
  if (depths.up === 0 || depths.down === 0) {
    // Direct line: the "ancestor" is A or B.
    addToApex(groups, { ...depths, viaA: null, viaB: null }, ancestorId);
    return;
  }
  addCollateral(groups, ancestorId, depths, vias);
};

const collectApexes = (levelsA: Level[], levelsB: Level[]): Apex[] => {
  const groups = new Map<string, Apex>();
  const depthsB = depthIndex(levelsB);
  for (const [up, level] of levelsA.entries()) {
    for (const [ancestorId, viasA] of level) {
      for (const down of depthsB.get(ancestorId) ?? []) {
        const viasB = levelsB[down]?.get(ancestorId);
        if (viasB) {
          addCommonAncestor(
            groups,
            ancestorId,
            { down, up },
            { a: viasA, b: viasB }
          );
        }
      }
    }
  }
  return [...groups.values()];
};

interface Link {
  relation: ParentRelation;
  familyId: string;
}

const UNKNOWN_LINK: Link = { familyId: "", relation: "unknown" };

/** The parent link child -> parent, preferring a biological one. */
const linkBetween = (
  snapshot: TreeSnapshot,
  childId: string,
  parentId: string
): Link => {
  let found: Link | null = null;
  for (const link of parentsOf(snapshot, childId)) {
    if (link.parentId !== parentId) {
      continue;
    }
    const candidate = { familyId: link.familyId, relation: link.relation };
    if (isBiological(link.relation)) {
      return candidate;
    }
    found ??= candidate;
  }
  return found ?? UNKNOWN_LINK;
};

/**
 * Persons from just below the apex down to the start of the walk:
 * `[via, …, start]`. Empty when `depth` is 0.
 */
const chainBelow = (
  levels: Level[],
  topId: string,
  via: string | null,
  depth: number
): string[] => {
  const chain: string[] = [];
  // Direct lines have no fixed child below the apex: take any.
  const [anyVia] = levels[depth]?.get(topId) ?? [];
  let current = via ?? anyVia ?? null;
  for (let level = depth - 1; level >= 0 && current !== null; level -= 1) {
    chain.push(current);
    const [next] = levels[level]?.get(current) ?? [];
    current = next ?? null;
  }
  return chain;
};

const upSteps = (snapshot: TreeSnapshot, chain: string[]): KinshipStep[] => {
  const steps: KinshipStep[] = [];
  for (const [index, parentId] of chain.entries()) {
    const childId = chain[index - 1];
    if (childId !== undefined) {
      steps.push({
        direction: "up",
        personId: parentId,
        ...linkBetween(snapshot, childId, parentId),
      });
    }
  }
  return steps;
};

const downSteps = (snapshot: TreeSnapshot, chain: string[]): KinshipStep[] => {
  const steps: KinshipStep[] = [];
  for (const [index, childId] of chain.entries()) {
    const parentId = chain[index - 1];
    if (parentId !== undefined) {
      steps.push({
        direction: "down",
        personId: childId,
        ...linkBetween(snapshot, childId, parentId),
      });
    }
  }
  return steps;
};

const isBiologicalApex = (
  snapshot: TreeSnapshot,
  apex: Apex,
  ancestorId: string
): boolean =>
  [apex.viaA, apex.viaB].every(
    (via) =>
      via === null ||
      isBiological(linkBetween(snapshot, via, ancestorId).relation)
  );

/**
 * A couple where only one partner is a biological parent of both lines
 * (e.g. step-parent recorded in the same family) is narrowed down to the
 * biological one, which turns the relationship into a half relationship.
 */
const preferBiological = (snapshot: TreeSnapshot, apex: Apex): string[] => {
  const sorted = apex.ancestorIds.toSorted();
  const biological = sorted.filter((ancestorId) =>
    isBiologicalApex(snapshot, apex, ancestorId)
  );
  return biological.length > 0 ? biological : sorted;
};

/** Both lines are children of one family: a lone parent is not "half". */
const sameFamily = (snapshot: TreeSnapshot, apex: Apex): boolean => {
  if (apex.viaA === null || apex.viaB === null) {
    return false;
  }
  const familiesB = new Set(
    (snapshot.familiesByChild.get(apex.viaB) ?? []).map((link) => link.familyId)
  );
  return (snapshot.familiesByChild.get(apex.viaA) ?? []).some((link) =>
    familiesB.has(link.familyId)
  );
};

const isHalf = (
  snapshot: TreeSnapshot,
  apex: Apex,
  ancestorIds: string[]
): boolean =>
  apex.up > 0 &&
  apex.down > 0 &&
  ancestorIds.length === 1 &&
  !(apex.ancestorIds.length === 1 && sameFamily(snapshot, apex));

const hasNonBiological = (path: KinshipStep[]): boolean =>
  path.some((step) => step.relation !== null && !isBiological(step.relation));

const toKinship = (
  context: SearchContext,
  ids: { from: string; to: string },
  apex: Apex
): Kinship => {
  const { snapshot } = context;
  const ancestorIds = preferBiological(snapshot, apex);
  const [top = ids.from] = ancestorIds;
  const below = chainBelow(context.levelsOf(ids.from), top, apex.viaA, apex.up);
  const above = chainBelow(context.levelsOf(ids.to), top, apex.viaB, apex.down);
  const path = [
    ...upSteps(snapshot, [...below.toReversed(), top]),
    ...downSteps(snapshot, [top, ...above]),
  ];
  return {
    commonAncestorIds: ancestorIds,
    down: apex.down,
    half: isHalf(snapshot, apex, ancestorIds),
    kind: path.some((step) => step.relation === "step") ? "step" : "blood",
    nonBiological: hasNonBiological(path),
    partnerFamilyType: null,
    path,
    up: apex.up,
    viaPartnerOfA: false,
    viaPartnerOfB: false,
  };
};

const byCloseness = (a: Kinship, b: Kinship): number =>
  a.up + a.down - (b.up + b.down) ||
  Number(a.half) - Number(b.half) ||
  Number(a.nonBiological) - Number(b.nonBiological) ||
  a.up - b.up ||
  (a.commonAncestorIds[0] ?? "").localeCompare(b.commonAncestorIds[0] ?? "");

const lineageKinships = (
  context: SearchContext,
  fromId: string,
  toId: string
): Kinship[] =>
  collectApexes(context.levelsOf(fromId), context.levelsOf(toId))
    .map((apex) => toKinship(context, { from: fromId, to: toId }, apex))
    .toSorted(byCloseness);

const closestLineage = (
  context: SearchContext,
  fromId: string,
  toId: string
): Kinship | null => lineageKinships(context, fromId, toId)[0] ?? null;

const selfKinship = (): Kinship => ({
  commonAncestorIds: [],
  down: 0,
  half: false,
  kind: "self",
  nonBiological: false,
  partnerFamilyType: null,
  path: [],
  up: 0,
  viaPartnerOfA: false,
  viaPartnerOfB: false,
});

const partnerStep = (personId: string, familyId: string): KinshipStep => ({
  direction: "partner",
  familyId,
  personId,
  relation: null,
});

const partnerKinship = (
  snapshot: TreeSnapshot,
  fromId: string,
  toId: string
): Kinship | null => {
  const shared = partnersOf(snapshot, fromId).filter(
    (link) => link.partnerId === toId
  );
  const link =
    shared.find(
      (candidate) =>
        snapshot.families.get(candidate.familyId)?.type === "marriage"
    ) ?? shared[0];
  if (!link) {
    return null;
  }
  return {
    ...selfKinship(),
    kind: "partner",
    partnerFamilyType: snapshot.families.get(link.familyId)?.type ?? null,
    path: [partnerStep(toId, link.familyId)],
  };
};

/**
 * A partner link at the end turns a direct ancestor into a step-parent, a
 * partner link at the start turns a descendant into a step-child; everything
 * else reached through a partner is an in-law.
 */
const affinalKind = (kinship: Kinship): Kinship["kind"] => {
  const stepParent = kinship.viaPartnerOfB && kinship.down === 0;
  const stepChild = kinship.viaPartnerOfA && kinship.up === 0;
  const single = kinship.viaPartnerOfA !== kinship.viaPartnerOfB;
  return single && (stepParent || stepChild) ? "step" : "in-law";
};

const withAffinalKind = (kinship: Kinship): Kinship => ({
  ...kinship,
  kind: affinalKind(kinship),
});

/** B is the partner of a relative of A. */
const viaPartnerOfB = (
  context: SearchContext,
  fromId: string,
  toId: string
): Kinship[] => {
  const result: Kinship[] = [];
  for (const link of partnersOf(context.snapshot, toId)) {
    if (link.partnerId === null || link.partnerId === fromId) {
      continue;
    }
    const inner = closestLineage(context, fromId, link.partnerId);
    if (inner) {
      result.push(
        withAffinalKind({
          ...inner,
          path: [...inner.path, partnerStep(toId, link.familyId)],
          viaPartnerOfB: true,
        })
      );
    }
  }
  return result;
};

/** B is a relative of A's partner. */
const viaPartnerOfA = (
  context: SearchContext,
  fromId: string,
  toId: string
): Kinship[] => {
  const result: Kinship[] = [];
  for (const link of partnersOf(context.snapshot, fromId)) {
    if (link.partnerId === null || link.partnerId === toId) {
      continue;
    }
    const inner = closestLineage(context, link.partnerId, toId);
    if (inner) {
      result.push(
        withAffinalKind({
          ...inner,
          path: [partnerStep(link.partnerId, link.familyId), ...inner.path],
          viaPartnerOfA: true,
        })
      );
    }
  }
  return result;
};

/** B is the partner of a relative of A's partner. */
const viaBothPartners = (
  context: SearchContext,
  fromId: string,
  toId: string
): Kinship[] => {
  const result: Kinship[] = [];
  for (const link of partnersOf(context.snapshot, fromId)) {
    if (link.partnerId === null || link.partnerId === toId) {
      continue;
    }
    for (const inner of viaPartnerOfB(context, link.partnerId, toId)) {
      result.push({
        ...inner,
        kind: "in-law",
        path: [partnerStep(link.partnerId, link.familyId), ...inner.path],
        viaPartnerOfA: true,
      });
    }
  }
  return result;
};

/** A's parent has a partner (not A's parent) whose child is B. */
const stepSibling = (
  snapshot: TreeSnapshot,
  fromId: string,
  toId: string
): Kinship | null => {
  const parents = parentsOf(snapshot, fromId);
  const parentIds = new Set(parents.map((link) => link.parentId));
  for (const parent of parents) {
    for (const union of partnersOf(snapshot, parent.parentId)) {
      const stepParentId = union.partnerId;
      if (stepParentId === null || parentIds.has(stepParentId)) {
        continue;
      }
      const down = parentsOf(snapshot, toId).find(
        (link) => link.parentId === stepParentId
      );
      if (down) {
        return {
          ...selfKinship(),
          down: 1,
          kind: "step",
          nonBiological: true,
          path: [
            {
              direction: "up",
              familyId: parent.familyId,
              personId: parent.parentId,
              relation: parent.relation,
            },
            partnerStep(stepParentId, union.familyId),
            {
              direction: "down",
              familyId: down.familyId,
              personId: toId,
              relation: down.relation,
            },
          ],
          up: 1,
        };
      }
    }
  }
  return null;
};

const closestAffinal = (
  context: SearchContext,
  fromId: string,
  toId: string
): Kinship | null => {
  const single = [
    ...viaPartnerOfB(context, fromId, toId),
    ...viaPartnerOfA(context, fromId, toId),
  ].toSorted(byCloseness);
  return (
    single[0] ??
    stepSibling(context.snapshot, fromId, toId) ??
    viaBothPartners(context, fromId, toId).toSorted(byCloseness)[0] ??
    null
  );
};

const bothKnown = (
  snapshot: TreeSnapshot,
  fromId: string,
  toId: string
): boolean => snapshot.persons.has(fromId) && snapshot.persons.has(toId);

/**
 * A line that climbs past a common ancestor and returns through the same
 * person is not a relationship of its own (siblings are not also their own
 * distant cousins), so every person may appear on a path only once.
 */
const isSimplePath = (kinship: Kinship, fromId: string): boolean => {
  const seen = new Set([fromId]);
  for (const step of kinship.path) {
    if (seen.has(step.personId)) {
      return false;
    }
    seen.add(step.personId);
  }
  return true;
};

/**
 * Every distinct lineage relationship between A and B (several in case of
 * pedigree collapse, e.g. double first cousins), closest first. Two results
 * are distinct when they differ in their generation distances or in the pair
 * of apex children the two lines descend from.
 */
export const findAllKinships = (
  snapshot: TreeSnapshot,
  fromId: string,
  toId: string,
  options: KinshipOptions = {}
): Kinship[] => {
  if (fromId === toId || !bothKnown(snapshot, fromId, toId)) {
    return [];
  }
  return lineageKinships(createContext(snapshot, options), fromId, toId).filter(
    (kinship) => isSimplePath(kinship, fromId)
  );
};

/**
 * The closest relationship, i.e. what B is to A. Precedence: self, partner,
 * lineage (closest first), then step / in-law relationships. `null` when the
 * two are not related within `maxGenerations`.
 */
export const findKinship = (
  snapshot: TreeSnapshot,
  fromId: string,
  toId: string,
  options: KinshipOptions = {}
): Kinship | null => {
  if (!bothKnown(snapshot, fromId, toId)) {
    return null;
  }
  if (fromId === toId) {
    return selfKinship();
  }
  const context = createContext(snapshot, options);
  return (
    partnerKinship(snapshot, fromId, toId) ??
    closestLineage(context, fromId, toId) ??
    closestAffinal(context, fromId, toId)
  );
};
