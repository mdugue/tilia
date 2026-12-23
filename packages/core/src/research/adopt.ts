import { fromCanonical } from "../dates";
import type { Sex } from "../schema";
import { comparableSex, isTakenIn, partnersOf } from "../snapshot/selectors";
import type { TreeSnapshot } from "../snapshot/types";
import {
  addChild,
  addCitation,
  addEvent,
  addFamily,
  addName,
  addPartner,
  addPerson,
  addPlace,
  addSource,
} from "../store/commands";
import type { CitationTarget } from "../store/commands";
import type { Tx } from "../store/tx";
import { counterpartOf } from "./compare";
import type { RecordRelative, ResearchFact, ResearchRecord } from "./types";

const keyOf = (parentId: string | null, name: string) =>
  `${parentId ?? ""}|${name}`;

/**
 * The place a source writes as "Lindenau, Sachsen": the levels the tree has
 * are used, the others are added below them.
 */
const placeResolver = (tx: Tx, snapshot: TreeSnapshot) => {
  const known = new Map<string, string>();
  for (const place of snapshot.places.values()) {
    known.set(keyOf(place.parentId, place.name), place.id);
  }
  return (label: string): string | null => {
    const levels = label
      .split(",")
      .map((level) => level.trim())
      .filter(Boolean);
    let parentId: string | null = null;
    for (const name of levels.toReversed()) {
      const key = keyOf(parentId, name);
      const id: string = known.get(key) ?? addPlace(tx, { name, parentId });
      known.set(key, id);
      parentId = id;
    }
    return parentId;
  };
};

const slotFor = (sex: Sex): 1 | 2 => (sex === "F" ? 2 : 1);

/** A new family with one partner, in the seat such a partner usually has. */
const familyWith = (tx: Tx, personId: string, sex: Sex): string => {
  const familyId = addFamily(tx);
  addPartner(tx, familyId, personId, slotFor(sex));
  return familyId;
};

/** Seats a partner beside whoever is there already. */
const seat = (
  tx: Tx,
  snapshot: TreeSnapshot,
  { familyId, personId, sex }: { familyId: string; personId: string; sex: Sex }
): void => {
  const taken = snapshot.partnersByFamily.get(familyId)?.[0]?.slot;
  let slot = slotFor(sex);
  if (taken !== undefined) {
    slot = taken === 1 ? 2 : 1;
  }
  addPartner(tx, familyId, personId, slot);
};

/** The family the person was born into, or a new one with them as its child. */
const birthFamilyOf = (
  tx: Tx,
  snapshot: TreeSnapshot,
  personId: string
): string => {
  const link = snapshot.familiesByChild
    .get(personId)
    ?.find((entry) => !isTakenIn(snapshot, entry));
  if (link) {
    return link.familyId;
  }
  const familyId = addFamily(tx);
  addChild(tx, familyId, personId);
  return familyId;
};

/**
 * A family of the person alone whose children all have this other parent by
 * the entry; `null` stands for one the entry does not know. So a child taken
 * over before its other parent, or after, ends up in the one family (D-120).
 */
const familyAloneFor = (
  snapshot: TreeSnapshot,
  personId: string,
  record: ResearchRecord,
  coParentId: string | null
): string | undefined => {
  const coParents = new Map<string, string | null>();
  for (const relative of record.relatives) {
    const childId =
      relative.relation === "child"
        ? counterpartOf(snapshot, personId, relative)
        : null;
    if (childId) {
      coParents.set(childId, relative.coParentId);
    }
  }
  return partnersOf(snapshot, personId).find(
    ({ familyId, partnerId }) =>
      partnerId === null &&
      (snapshot.childrenByFamily.get(familyId) ?? []).every(
        (child) => coParents.get(child.childId) === coParentId
      )
  )?.familyId;
};

const familyWithCoParent = (
  snapshot: TreeSnapshot,
  personId: string,
  record: ResearchRecord,
  coParentId: string | null
): string | undefined => {
  const coParent = record.relatives.find(
    (relative) =>
      relative.relation === "partner" && relative.person.id === coParentId
  );
  const partnerId = coParent && counterpartOf(snapshot, personId, coParent);
  return partnerId
    ? partnersOf(snapshot, personId).find(
        (link) => link.partnerId === partnerId
      )?.familyId
    : undefined;
};

/** Ties the new person to the one the entry is about; returns the tie. */
const tie = (
  tx: Tx,
  snapshot: TreeSnapshot,
  context: {
    personId: string;
    newId: string;
    record: ResearchRecord;
    relative: RecordRelative;
  }
): CitationTarget => {
  const { newId, personId, record, relative } = context;
  const { coParentId, person, relation } = relative;
  if (relation === "parent") {
    const familyId = birthFamilyOf(tx, snapshot, personId);
    seat(tx, snapshot, { familyId, personId: newId, sex: person.sex });
    return { id: familyId, kind: "family" };
  }
  if (relation === "sibling") {
    const familyId = birthFamilyOf(tx, snapshot, personId);
    return { id: addChild(tx, familyId, newId), kind: "family_child" };
  }
  const ownSex = comparableSex(snapshot, personId);
  if (relation === "partner") {
    const familyId =
      familyAloneFor(snapshot, personId, record, person.id) ??
      familyWith(tx, personId, ownSex);
    const taken = snapshot.partnersByFamily.has(familyId);
    if (taken) {
      seat(tx, snapshot, { familyId, personId: newId, sex: person.sex });
    } else {
      addPartner(tx, familyId, newId, slotFor(ownSex) === 1 ? 2 : 1);
    }
    return { id: familyId, kind: "family" };
  }
  const familyId =
    familyWithCoParent(snapshot, personId, record, coParentId) ??
    familyAloneFor(snapshot, personId, record, coParentId) ??
    familyWith(tx, personId, ownSex);
  return { id: addChild(tx, familyId, newId), kind: "family_child" };
};

/** The site as a source: the one the tree has, else a new one. */
const sourceFor = (tx: Tx, snapshot: TreeSnapshot, site: string): string => {
  for (const source of snapshot.sources.values()) {
    if (source.type === "online_tree" && source.title === site) {
      return source.id;
    }
  }
  return addSource(tx, { title: site, type: "online_tree" });
};

/**
 * Takes a relative over from an entry: the person with their name, birth and
 * death, their tie to `personId`, and one citation of their own entry on all
 * of it. An online tree draws conclusions from other sources, so it is cited
 * as an authored work, never as proof (ADR 016). Returns the new person.
 */
export const adoptRelative = (
  tx: Tx,
  snapshot: TreeSnapshot,
  personId: string,
  record: ResearchRecord,
  relative: RecordRelative
): string => {
  const { person } = relative;
  const newId = addPerson(tx, { sex: person.sex });
  const targets: CitationTarget[] = [
    {
      id: addName(tx, newId, {
        given: person.given,
        isPrimary: true,
        surname: person.surname,
        type: "birth",
      }),
      kind: "name",
    },
  ];
  const placeFor = placeResolver(tx, snapshot);
  const addFact = (type: "birth" | "death", { date, place }: ResearchFact) => {
    if (!(date || place)) {
      return;
    }
    targets.push({
      id: addEvent(tx, {
        date: date ? fromCanonical(date) : null,
        placeId: place ? placeFor(place) : null,
        principalId: newId,
        type,
      }),
      kind: "event",
    });
  };
  addFact("birth", person.birth);
  addFact("death", person.death);
  targets.push(tie(tx, snapshot, { newId, personId, record, relative }));
  addCitation(tx, {
    page: person.id,
    sourceId: sourceFor(tx, snapshot, record.site),
    sourceKind: "authored",
    targets,
    url: person.url,
  });
  return newId;
};
