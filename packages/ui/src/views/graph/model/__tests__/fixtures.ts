import {
  buildSnapshot,
  createDemoTree,
  displayName,
  openTreeStore,
} from "@urahn/core";
import type {
  Family,
  FamilyChild,
  FamilyPartner,
  ParentRelation,
  Person,
  TreeRows,
  TreeSnapshot,
} from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import type { GraphModel, GraphPerson } from "../types";

export const loadDemo = async (): Promise<TreeSnapshot> => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await createDemoTree(store);
  return await store.snapshot();
};

export const idByName = (snapshot: TreeSnapshot, name: string): string => {
  for (const id of snapshot.persons.keys()) {
    if (displayName(snapshot, id) === name) {
      return id;
    }
  }
  throw new Error(`No person named ${name}`);
};

export const personNamed = (model: GraphModel, name: string): GraphPerson => {
  const person = model.persons.find((entry) => entry.name === name);
  if (!person) {
    throw new Error(`${name} is not in the graph`);
  }
  return person;
};

export const namesOf = (model: GraphModel, nodeIds: string[]): string[] =>
  nodeIds.map(
    (id) => model.persons.find((person) => person.id === id)?.name ?? id
  );

const BASE = { createdAt: 0, deletedAt: null, updatedAt: 0 };

export interface SyntheticFamily {
  id: string;
  partners: string[];
  children: (string | { id: string; r1: ParentRelation; r2: ParentRelation })[];
}

const emptyRows = (): TreeRows => ({
  citationLinks: [],
  citations: [],
  associations: [],
  posterDesigns: [],
  eventParticipants: [],
  events: [],
  families: [],
  familyChildren: [],
  familyPartners: [],
  media: [],
  mediaLinks: [],
  meta: [],
  names: [],
  notes: [],
  persons: [],
  placeNames: [],
  places: [],
  repositories: [],
  sources: [],
});

const person = (id: string): Person => ({
  ...BASE,
  extensions: null,
  gedcomXref: null,
  id,
  isLiving: null,
  isPrivate: false,
  lineage: null,
  primaryMediaId: null,
  sex: "U",
  uid: null,
});

const family = (id: string): Family => ({
  ...BASE,
  extensions: null,
  gedcomXref: null,
  id,
  type: "marriage",
  uid: null,
});

const partner = (
  familyId: string,
  personId: string,
  slot: number
): FamilyPartner => ({
  ...BASE,
  familyId,
  id: `${familyId}/${personId}`,
  personId,
  slot,
});

const child = (
  familyId: string,
  entry: SyntheticFamily["children"][number],
  sortOrder: number
): FamilyChild => {
  const link =
    typeof entry === "string"
      ? { id: entry, r1: "biological" as const, r2: "biological" as const }
      : entry;
  return {
    ...BASE,
    childId: link.id,
    extensions: null,
    familyId,
    id: `${familyId}>${link.id}`,
    relationToPartner1: link.r1,
    relationToPartner2: link.r2,
    sortOrder,
  };
};

/** A snapshot of unnamed persons from a list of unions. */
export const syntheticSnapshot = (
  personIds: readonly string[],
  families: readonly SyntheticFamily[]
): TreeSnapshot => {
  const rows = emptyRows();
  rows.persons = personIds.map(person);
  for (const entry of families) {
    rows.families.push(family(entry.id));
    for (const [index, personId] of entry.partners.entries()) {
      rows.familyPartners.push(partner(entry.id, personId, index + 1));
    }
    for (const [index, link] of entry.children.entries()) {
      rows.familyChildren.push(child(entry.id, link, index));
    }
  }
  return buildSnapshot(rows);
};

const SHIFT_CYCLE = 8;

const id = (generation: number, index: number, side: "l" | "r"): string =>
  `g${generation}-${index}${side}`;

/**
 * A wide, heavily intermarried tree: every generation has `couples`
 * couples with two children each, who marry into other couples' families.
 */
export const generatedTree = (
  generations: number,
  couples: number
): { snapshot: TreeSnapshot; middleId: string } => {
  const personIds: string[] = [];
  const families: SyntheticFamily[] = [];
  for (let generation = 0; generation < generations; generation += 1) {
    // A growing shift keeps the ancestors of one person mostly distinct.
    const shift = 2 ** (generation % SHIFT_CYCLE);
    for (let index = 0; index < couples; index += 1) {
      personIds.push(id(generation, index, "l"), id(generation, index, "r"));
      families.push({
        children:
          generation + 1 < generations
            ? [
                id(generation + 1, index, "l"),
                id(generation + 1, (index + shift) % couples, "r"),
              ]
            : [],
        id: `f${generation}-${index}`,
        partners: [id(generation, index, "l"), id(generation, index, "r")],
      });
    }
  }
  return {
    middleId: id(Math.floor(generations / 2), Math.floor(couples / 2), "l"),
    snapshot: syntheticSnapshot(personIds, families),
  };
};
