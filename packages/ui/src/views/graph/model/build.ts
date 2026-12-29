import {
  displayName,
  isBiological,
  marriageOf,
  partnersInOrder,
  relationIn,
} from "@urahn/core";
import type {
  FamilyChild,
  Locale,
  ParentRelation,
  TreeSnapshot,
} from "@urahn/core";

import { lifespanOf, yearOfEvent } from "../../../lib/event-year";
import { byRow, orderPersons } from "./order";
import { settleRanks } from "./rank";
import { selectConnected, selectNeighbourhood } from "./select";
import type { Selection, Visit } from "./select";
import { withSlots } from "./slots";
import {
  EMPTY,
  EMPTY_MODEL,
  openedByHand,
  personNodeId,
  unionNodeId,
} from "./types";
import type {
  ChildEdge,
  GraphEdge,
  GraphModel,
  GraphModelOptions,
  GraphPerson,
  GraphUnion,
} from "./types";

/**
 * The parent families that are not shown, and the parents showing them
 * would connect, each counted once. A hidden family may name no parent yet.
 */
const hiddenParentsOf = (
  snapshot: TreeSnapshot,
  selection: Selection,
  personId: string
): Pick<GraphPerson, "hasHiddenParents" | "hiddenParents"> => {
  const hidden = (snapshot.familiesByChild.get(personId) ?? EMPTY).filter(
    (link) => !selection.families.has(link.familyId)
  );
  const parents = hidden.flatMap(
    (link) => snapshot.partnersByFamily.get(link.familyId) ?? EMPTY
  );
  return {
    hasHiddenParents: hidden.length > 0,
    hiddenParents: new Set(parents.map((partner) => partner.personId)).size,
  };
};

/**
 * The children and partners that opening the person's children would
 * bring in, each counted once. A partner without a shown child would
 * otherwise have no handle at all.
 */
const hiddenBelowOf = (
  snapshot: TreeSnapshot,
  selection: Selection,
  personId: string
): Pick<GraphPerson, "hiddenChildren" | "hiddenPartners"> => {
  const children = new Set<string>();
  const partners = new Set<string>();
  for (const familyId of snapshot.familiesByPartner.get(personId) ?? EMPTY) {
    for (const partner of snapshot.partnersByFamily.get(familyId) ?? EMPTY) {
      if (
        partner.personId !== personId &&
        !selection.visits.has(partner.personId)
      ) {
        partners.add(partner.personId);
      }
    }
    // A shown union counts its children at its own handle.
    if (selection.families.has(familyId)) {
      continue;
    }
    for (const child of snapshot.childrenByFamily.get(familyId) ?? EMPTY) {
      if (!selection.visits.has(child.childId)) {
        children.add(child.childId);
      }
    }
  }
  return { hiddenChildren: children.size, hiddenPartners: partners.size };
};

const toPerson = (
  snapshot: TreeSnapshot,
  selection: Selection,
  options: GraphModelOptions,
  personId: string,
  visit: Visit
): GraphPerson => ({
  ...hiddenParentsOf(snapshot, selection, personId),
  childrenOpened: openedByHand(options, "down", personId),
  ...hiddenBelowOf(snapshot, selection, personId),
  id: personNodeId(personId),
  isFocus: personId === options.focusId,
  lifespan: lifespanOf(snapshot, personId, options.locale ?? "de"),
  name: displayName(snapshot, personId),
  parentsOpened: openedByHand(options, "up", personId),
  personId,
  rank: visit.rank,
  sex: snapshot.persons.get(personId)?.sex ?? "U",
});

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
    relation: relationIn(link, partner.slot),
  }));
};

export const toChildEdge = (
  snapshot: TreeSnapshot,
  link: FamilyChild
): ChildEdge => {
  const relations = relationsOf(snapshot, link);
  // An adoption by one says more than nothing known of the other.
  const decisive =
    relations.find((entry) => !isBiological(entry.relation)) ??
    relations.find((entry) => entry.relation !== "biological") ??
    relations[0];
  const relation = decisive?.relation ?? "biological";
  const uniform = relations.every((entry) => entry.relation === relation);
  return {
    appliesToPersonId: uniform ? null : (decisive?.personId ?? null),
    id: `e:${link.familyId}:c:${link.childId}`,
    kind: "child",
    relation,
    source: unionNodeId(link.familyId),
    target: personNodeId(link.childId),
  };
};

/** What a union says of itself, whoever of it is shown. */
export const unionOf = (
  snapshot: TreeSnapshot,
  familyId: string
): Pick<GraphUnion, "familyId" | "id" | "marriageYear" | "type"> => ({
  familyId,
  id: unionNodeId(familyId),
  // The event the side panel names: the main one, else banns or the like.
  marriageYear: yearOfEvent(marriageOf(snapshot, familyId)),
  type: snapshot.families.get(familyId)?.type ?? "unknown",
});

/** The line from a partner to their union, the same in every tree. */
export const partnerEdgeId = (familyId: string, personId: string): string =>
  `e:${familyId}:p:${personId}`;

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
  options: GraphModelOptions,
  familyId: string
): UnionParts => {
  const own = unionOf(snapshot, familyId);
  const { id } = own;
  const edges: GraphEdge[] = [];
  const partnerRanks: number[] = [];
  const childRanks: number[] = [];
  const partnerIds: string[] = [];
  const childIds: string[] = [];
  for (const partner of partnersInOrder(snapshot, familyId)) {
    const visit = selection.visits.get(partner.personId);
    if (visit) {
      partnerRanks.push(visit.rank);
      partnerIds.push(personNodeId(partner.personId));
      edges.push({
        id: partnerEdgeId(familyId, partner.personId),
        kind: "partner",
        source: personNodeId(partner.personId),
        target: id,
      });
    }
  }
  let hiddenChildren = 0;
  for (const link of snapshot.childrenByFamily.get(familyId) ?? EMPTY) {
    const visit = selection.visits.get(link.childId);
    if (visit) {
      childRanks.push(visit.rank);
      childIds.push(personNodeId(link.childId));
      edges.push(toChildEdge(snapshot, link));
    } else {
      hiddenChildren += 1;
    }
  }
  return {
    edges,
    union: {
      ...own,
      childIds,
      childrenOpened: openedByHand(options, "down", id),
      hiddenChildren,
      partnerIds,
      rank: unionRank(partnerRanks, childRanks),
    },
  };
};

/** The persons and unions of a selection as nodes, in the order they stand. */
const modelOf = (
  snapshot: TreeSnapshot,
  options: GraphModelOptions,
  selection: Selection
): GraphModel => {
  settleRanks(snapshot, selection);
  const persons: GraphPerson[] = [];
  const position = new Map<string, number>();
  for (const personId of orderPersons(snapshot, selection, options.focusId)) {
    const visit = selection.visits.get(personId);
    if (visit) {
      position.set(personNodeId(personId), persons.length);
      persons.push(toPerson(snapshot, selection, options, personId, visit));
    }
  }
  const inRows = byRow(position);
  const parts = [...selection.families]
    .map((familyId) => toUnion(snapshot, selection, options, familyId))
    // Stable sort: unions follow their leftmost partner (or child).
    .toSorted((a, b) => inRows(a.union, b.union));
  return {
    edges: parts.flatMap((part) => part.edges),
    persons,
    unions: parts.map((part) => part.union),
  };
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
  const model = modelOf(
    snapshot,
    options,
    selectNeighbourhood(snapshot, options)
  );
  return options.editing ? withSlots(snapshot, model, options.focusId) : model;
};

/** Everybody who hangs together with somebody; no one is the focus. */
const connectedModel = (
  snapshot: TreeSnapshot,
  startId: string,
  locale: Locale
): GraphModel => {
  const { persons, ...model } = modelOf(
    snapshot,
    // Whom they are gathered from only decides the order.
    { down: 0, focusId: startId, locale, up: 0 },
    selectConnected(snapshot, startId)
  );
  return {
    ...model,
    persons: persons.map((person) => ({ ...person, isFocus: false })),
  };
};

/** Everybody of a family, each tree that is joined to no other on its own. */
export const buildWholeModels = (
  snapshot: TreeSnapshot,
  locale: Locale
): GraphModel[] => {
  const seen = new Set<string>();
  const models: GraphModel[] = [];
  // From the youngest generation on, whose ancestors stand in their order.
  for (const personId of [...snapshot.persons.keys()].toReversed()) {
    if (!seen.has(personId)) {
      const model = connectedModel(snapshot, personId, locale);
      for (const person of model.persons) {
        seen.add(person.personId);
      }
      models.push(model);
    }
  }
  return models.toSorted((a, b) => b.persons.length - a.persons.length);
};
