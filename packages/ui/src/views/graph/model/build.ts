import { birthOf, deathOf, displayName } from "@tilia/core";
import type { FamilyChild, ParentRelation, TreeSnapshot } from "@tilia/core";

import { yearOfEvent } from "../../../lib/event-year";
import { orderPersons } from "./order";
import { settleRanks } from "./rank";
import { selectNeighbourhood } from "./select";
import type { Selection, Visit } from "./select";
import { withSlots } from "./slots";
import { EMPTY_MODEL, personNodeId, unionNodeId } from "./types";
import type {
  ChildEdge,
  GraphEdge,
  GraphModel,
  GraphModelOptions,
  GraphPerson,
  GraphUnion,
} from "./types";

const EMPTY: readonly never[] = [];

const lifespanOf = (snapshot: TreeSnapshot, personId: string): string => {
  const born = yearOfEvent(birthOf(snapshot, personId));
  const died = yearOfEvent(deathOf(snapshot, personId));
  if (born !== null && died !== null) {
    return `${born}–${died}`;
  }
  if (born !== null) {
    return `* ${born}`;
  }
  return died === null ? "" : `† ${died}`;
};

const hasHiddenParents = (
  snapshot: TreeSnapshot,
  selection: Selection,
  personId: string
): boolean =>
  (snapshot.familiesByChild.get(personId) ?? EMPTY).some(
    (link) => !selection.families.has(link.familyId)
  );

/** The parents a click on "show parents" would connect, each counted once. */
const hiddenParentsOf = (
  snapshot: TreeSnapshot,
  selection: Selection,
  personId: string
): number => {
  const parents = new Set<string>();
  for (const { familyId } of snapshot.familiesByChild.get(personId) ?? EMPTY) {
    if (!selection.families.has(familyId)) {
      for (const partner of snapshot.partnersByFamily.get(familyId) ?? EMPTY) {
        parents.add(partner.personId);
      }
    }
  }
  return parents.size;
};

/** The children that are not shown, each counted once. */
const hiddenChildrenOf = (
  snapshot: TreeSnapshot,
  selection: Selection,
  personId: string
): number => {
  const children = new Set<string>();
  for (const familyId of snapshot.familiesByPartner.get(personId) ?? EMPTY) {
    for (const child of snapshot.childrenByFamily.get(familyId) ?? EMPTY) {
      if (!selection.visits.has(child.childId)) {
        children.add(child.childId);
      }
    }
  }
  return children.size;
};

const toPerson = (
  snapshot: TreeSnapshot,
  selection: Selection,
  focusId: string,
  personId: string,
  visit: Visit
): GraphPerson => {
  const hiddenChildren = hiddenChildrenOf(snapshot, selection, personId);
  return {
    childrenExpanded: visit.childrenExpanded,
    hasHiddenChildren: hiddenChildren > 0,
    hasHiddenParents: hasHiddenParents(snapshot, selection, personId),
    hiddenChildren,
    hiddenParents: hiddenParentsOf(snapshot, selection, personId),
    id: personNodeId(personId),
    isFocus: personId === focusId,
    lifespan: lifespanOf(snapshot, personId),
    name: displayName(snapshot, personId),
    parentsExpanded: visit.parentsExpanded,
    personId,
    rank: visit.rank,
    sex: snapshot.persons.get(personId)?.sex ?? "U",
  };
};

const marriageYearOf = (
  snapshot: TreeSnapshot,
  familyId: string
): number | null =>
  yearOfEvent(
    (snapshot.eventsByFamily.get(familyId) ?? EMPTY).find(
      (event) => event.type === "marriage"
    )
  );

interface ParentRelationOf {
  personId: string;
  relation: ParentRelation;
}

/** The relation of a child to each recorded partner of the union. */
const relationsOf = (
  snapshot: TreeSnapshot,
  link: FamilyChild
): ParentRelationOf[] => {
  const partners = snapshot.partnersByFamily.get(link.familyId) ?? EMPTY;
  if (partners.length === 0) {
    return [{ personId: "", relation: link.relationToPartner1 }];
  }
  return partners.map((partner) => ({
    personId: partner.personId,
    relation:
      partner.slot === 1 ? link.relationToPartner1 : link.relationToPartner2,
  }));
};

const toChildEdge = (snapshot: TreeSnapshot, link: FamilyChild): ChildEdge => {
  const relations = relationsOf(snapshot, link);
  const decisive =
    relations.find((entry) => entry.relation !== "biological") ?? relations[0];
  const relation = decisive?.relation ?? "biological";
  const uniform = relations.every((entry) => entry.relation === relation);
  return {
    appliesToPersonId: uniform ? null : (decisive?.personId ?? null),
    biological: relation === "biological",
    id: `e:${link.familyId}:c:${link.childId}`,
    kind: "child",
    relation,
    source: unionNodeId(link.familyId),
    target: personNodeId(link.childId),
  };
};

interface UnionParts {
  union: GraphUnion;
  edges: GraphEdge[];
}

const unionRank = (partnerRanks: number[], childRanks: number[]): number =>
  partnerRanks.length > 0
    ? Math.max(...partnerRanks)
    : Math.min(...childRanks, 1) - 1;

const toUnion = (
  snapshot: TreeSnapshot,
  selection: Selection,
  familyId: string
): UnionParts => {
  const id = unionNodeId(familyId);
  const edges: GraphEdge[] = [];
  const partnerRanks: number[] = [];
  const childRanks: number[] = [];
  const partnerIds: string[] = [];
  const childIds: string[] = [];
  for (const partner of snapshot.partnersByFamily.get(familyId) ?? EMPTY) {
    const visit = selection.visits.get(partner.personId);
    if (visit) {
      partnerRanks.push(visit.rank);
      partnerIds.push(personNodeId(partner.personId));
      edges.push({
        id: `e:${familyId}:p:${partner.personId}`,
        kind: "partner",
        slot: partner.slot,
        source: personNodeId(partner.personId),
        target: id,
      });
    }
  }
  for (const link of snapshot.childrenByFamily.get(familyId) ?? EMPTY) {
    const visit = selection.visits.get(link.childId);
    if (visit) {
      childRanks.push(visit.rank);
      childIds.push(personNodeId(link.childId));
      edges.push(toChildEdge(snapshot, link));
    }
  }
  return {
    edges,
    union: {
      childIds,
      familyId,
      id,
      marriageYear: marriageYearOf(snapshot, familyId),
      partnerIds,
      rank: unionRank(partnerRanks, childRanks),
      type: snapshot.families.get(familyId)?.type ?? "unknown",
    },
  };
};

const anchorOf = (
  union: GraphUnion,
  position: ReadonlyMap<string, number>
): number => {
  const members =
    union.partnerIds.length > 0 ? union.partnerIds : union.childIds;
  return Math.min(...members.map((id) => position.get(id) ?? 0));
};

/**
 * The focus person's neighbourhood as a DAG of person and union nodes.
 * Pure and deterministic: the same input yields the same output order.
 */
export const buildGraphModel = (
  snapshot: TreeSnapshot,
  options: GraphModelOptions
): GraphModel => {
  if (!snapshot.persons.has(options.focusId)) {
    return EMPTY_MODEL;
  }
  const selection = selectNeighbourhood(snapshot, options);
  settleRanks(snapshot, selection);
  const persons: GraphPerson[] = [];
  const position = new Map<string, number>();
  for (const personId of orderPersons(snapshot, selection, options.focusId)) {
    const visit = selection.visits.get(personId);
    if (visit) {
      position.set(personNodeId(personId), persons.length);
      persons.push(
        toPerson(snapshot, selection, options.focusId, personId, visit)
      );
    }
  }
  const parts = [...selection.families]
    .map((familyId) => toUnion(snapshot, selection, familyId))
    // Stable sort: unions follow their leftmost partner (or child).
    .toSorted(
      (a, b) =>
        a.union.rank - b.union.rank ||
        anchorOf(a.union, position) - anchorOf(b.union, position)
    );
  const model: GraphModel = {
    edges: parts.flatMap((part) => part.edges),
    persons,
    unions: parts.map((part) => part.union),
  };
  return options.editing ? withSlots(snapshot, model, options.focusId) : model;
};
