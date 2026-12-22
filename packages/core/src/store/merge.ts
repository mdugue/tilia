import { carryKeptApart } from "../duplicates/apart";
import { identityOf } from "../ids";
import type { Identified } from "../ids";
import {
  eventParticipants,
  familyChildren,
  familyPartners,
  personAssociations,
  personNames,
  persons,
} from "../schema";
import type { GedcomExtensionNode } from "../schema";
import { targetKey } from "../snapshot/types";
import type { Person, TreeSnapshot } from "../snapshot/types";
import { addEvent } from "./commands";
import {
  childForBoth,
  LinkMover,
  participantForBoth,
  saysAll,
  tieForBoth,
} from "./merge-links";
import { META_KEYS } from "./store";
import type { PatchValues, Tx } from "./tx";

/*
 * Two records of the same person become one. Nothing that was recorded is
 * thrown away: names, events, families, findings, notes and media of the
 * duplicate move to the person that stays; a link that would then exist
 * twice becomes one that says what both said (`merge-links.ts`). Events are
 * not compared here, so two births remain two births; `mergeDuplicate` is
 * what settles them, and the relatives.
 */

/** How much is recorded for a person; the fuller record is the one to keep. */
export const personWeight = (
  snapshot: TreeSnapshot,
  personId: string
): number => {
  const key = targetKey("person", personId);
  return (
    (snapshot.namesByPerson.get(personId)?.length ?? 0) +
    (snapshot.participationsByPerson.get(personId)?.length ?? 0) +
    (snapshot.associationsByPerson.get(personId)?.length ?? 0) +
    (snapshot.familiesByPartner.get(personId)?.length ?? 0) +
    (snapshot.familiesByChild.get(personId)?.length ?? 0) +
    (snapshot.citationLinksByTarget.get(key)?.length ?? 0) +
    (snapshot.notesByTarget.get(key)?.length ?? 0) +
    (snapshot.mediaLinksByTarget.get(key)?.length ?? 0)
  );
};

export interface MergedPair {
  keepId: string;
  otherId: string;
}

/** Two records as a pair to merge: the fuller one stays, the first on a tie. */
export const mergedPairOf = (
  snapshot: TreeSnapshot,
  first: string,
  second: string
): MergedPair =>
  personWeight(snapshot, second) > personWeight(snapshot, first)
    ? { keepId: second, otherId: first }
    : { keepId: first, otherId: second };

const moveNames = (
  tx: Tx,
  snapshot: TreeSnapshot,
  keepId: string,
  otherId: string
): void => {
  const kept = snapshot.namesByPerson.get(keepId) ?? [];
  const hasPrimary = kept.some((name) => name.isPrimary);
  let sortOrder = Math.max(-1, ...kept.map((name) => name.sortOrder)) + 1;
  for (const name of snapshot.namesByPerson.get(otherId) ?? []) {
    tx.update(personNames, name.id, {
      isPrimary: name.isPrimary && !hasPrimary,
      personId: keepId,
      sortOrder,
    });
    sortOrder += 1;
  }
};

const moveParticipations = (
  tx: Tx,
  snapshot: TreeSnapshot,
  keepId: string,
  otherId: string
): void => {
  const there = [...(snapshot.participationsByPerson.get(keepId) ?? [])];
  for (const entry of snapshot.participationsByPerson.get(otherId) ?? []) {
    const index = there.findIndex(
      (kept) =>
        kept.eventId === entry.eventId &&
        kept.role === entry.role &&
        participantForBoth(kept, entry) !== null
    );
    const twin = there[index];
    const both = twin && participantForBoth(twin, entry);
    if (twin && both) {
      if (!saysAll(twin, both)) {
        there[index] = { ...twin, ...both };
        tx.update(eventParticipants, twin.id, both);
      }
      tx.remove(eventParticipants, entry.id);
    } else {
      tx.update(eventParticipants, entry.id, { personId: keepId });
    }
  }
};

/**
 * Ties held by and naming the duplicate move over. A tie between the two
 * would name the person itself and is dropped; one the person that stays
 * already has becomes one with it, unless the two are told differently
 * ("Pflegekind" and "Nachbar", both of the role `other`).
 */
const moveAssociations = (
  tx: Tx,
  snapshot: TreeSnapshot,
  keepId: string,
  otherId: string
): void => {
  const there = [
    ...(snapshot.associationsByPerson.get(keepId) ?? []),
    ...(snapshot.associationsByAssociate.get(keepId) ?? []),
  ].filter((tie) => tie.personId !== otherId && tie.associateId !== otherId);
  const moved = (id: string): string => (id === otherId ? keepId : id);
  const ties = [
    ...(snapshot.associationsByPerson.get(otherId) ?? []),
    ...(snapshot.associationsByAssociate.get(otherId) ?? []),
  ];
  const seen = new Set<string>();
  for (const tie of ties) {
    if (seen.has(tie.id)) {
      continue;
    }
    seen.add(tie.id);
    const personId = moved(tie.personId);
    const associateId = moved(tie.associateId);
    const index = there.findIndex(
      (kept) =>
        kept.personId === personId &&
        kept.associateId === associateId &&
        kept.role === tie.role &&
        tieForBoth(kept, tie) !== null
    );
    const twin = there[index];
    const both = twin && tieForBoth(twin, tie);
    if (personId === associateId) {
      tx.remove(personAssociations, tie.id);
    } else if (twin && both) {
      if (!saysAll(twin, both)) {
        there[index] = { ...twin, ...both };
        tx.update(personAssociations, twin.id, both);
      }
      tx.remove(personAssociations, tie.id);
    } else {
      there.push({ ...tie, associateId, personId });
      tx.update(personAssociations, tie.id, { associateId, personId });
    }
  }
};

const moveFamilies = (
  tx: Tx,
  snapshot: TreeSnapshot,
  links: LinkMover,
  keepId: string,
  otherId: string
): void => {
  const partnerIn = new Set(snapshot.familiesByPartner.get(keepId));
  for (const familyId of snapshot.familiesByPartner.get(otherId) ?? []) {
    for (const partner of snapshot.partnersByFamily.get(familyId) ?? []) {
      if (partner.personId !== otherId) {
        continue;
      }
      if (partnerIn.has(familyId)) {
        tx.remove(familyPartners, partner.id);
      } else {
        tx.update(familyPartners, partner.id, { personId: keepId });
      }
    }
  }
  const childIn = new Map(
    (snapshot.familiesByChild.get(keepId) ?? []).map((child) => [
      child.familyId,
      child,
    ])
  );
  for (const child of snapshot.familiesByChild.get(otherId) ?? []) {
    const kept = childIn.get(child.familyId);
    if (kept) {
      // What hangs on the parentage stays, at the row that is kept.
      links.all("family_child", child.id, kept.id);
      const both = childForBoth(kept, child);
      if (!saysAll(kept, both)) {
        tx.update(familyChildren, kept.id, both);
      }
      tx.remove(familyChildren, child.id);
    } else {
      tx.update(familyChildren, child.id, { childId: keepId });
    }
  }
};

const isChildOf = (
  snapshot: TreeSnapshot,
  childId: string,
  parentId: string
): boolean => {
  const parentIn = new Set(snapshot.familiesByPartner.get(parentId));
  return (snapshot.familiesByChild.get(childId) ?? []).some((child) =>
    parentIn.has(child.familyId)
  );
};

const areParentAndChild = (
  snapshot: TreeSnapshot,
  first: string,
  second: string
): boolean =>
  isChildOf(snapshot, first, second) || isChildOf(snapshot, second, first);

/**
 * Whether `mergePersons` takes these two: both exist, they are two, and
 * neither is a child of the other (one record would become its own parent).
 */
export const canMergePersons = (
  snapshot: TreeSnapshot,
  first: string,
  second: string
): boolean =>
  first !== second &&
  snapshot.persons.has(first) &&
  snapshot.persons.has(second) &&
  !areParentAndChild(snapshot, first, second);

/** Label of the fact that keeps a second line; the `TYPE` GEDCOM writes. */
export const SECOND_LINEAGE_LABEL = "Lineage";

/** A record's identity and the further `UID`s it answers to. */
const uidValues = (extensions: readonly GedcomExtensionNode[] | null) =>
  (extensions ?? [])
    .filter((node) => node.tag === "UID" && node.value)
    .map((node) => node.value ?? "");

/** Every identity a record answers to: its own and the further `UID`s. */
export const identitiesOf = (
  row: Identified & Pick<Person, "extensions">
): string[] => [identityOf(row), ...uidValues(row.extensions)];

/**
 * The extensions of a record that takes in another one: the identities it
 * did not know yet as further `UID`s, read and not merely kept, so a file
 * that still names the other record finds this one (D-105); and what else
 * was kept of the other record's file, once.
 */
export const extensionsTakingIn = (
  keep: Identified & Pick<Person, "extensions">,
  identities: Iterable<string>,
  carried: readonly GedcomExtensionNode[] | null
): GedcomExtensionNode[] | null => {
  const known = new Set(identitiesOf(keep));
  const added: GedcomExtensionNode[] = [...new Set(identities)]
    .filter((value) => value && !known.has(value))
    .map((value) => ({ read: true, tag: "UID", value }));
  const kept = new Set(
    (keep.extensions ?? []).map((node) => JSON.stringify(node))
  );
  for (const node of carried ?? []) {
    if (node.tag !== "UID" && !kept.has(JSON.stringify(node))) {
      added.push(node);
    }
  }
  return added.length > 0
    ? [...(keep.extensions ?? []), ...added]
    : keep.extensions;
};

/** The identities a file gave a record: none it did not write itself. */
export const fileIdentitiesOf = (row: {
  uid?: string | null;
  extensions?: GedcomExtensionNode[] | null;
}): string[] => [
  ...(row.uid ? [row.uid] : []),
  ...uidValues(row.extensions ?? null),
];

type TakenIn = Partial<
  Pick<
    Person,
    | "extensions"
    | "isLiving"
    | "isPrivate"
    | "lineage"
    | "primaryMediaId"
    | "sex"
  >
>;

/**
 * What a person that stays takes in from another record of them: what it
 * does not know yet (sex, living, portrait, line, identities), and the
 * other's line where both begin one, which only one person can found and
 * so stays as a fact of theirs.
 */
export const personTakingIn = (
  keep: Person,
  other: TakenIn,
  identities: Iterable<string>
): {
  patch: PatchValues<typeof persons>;
  secondLineage: string | null;
} => ({
  patch: {
    extensions: extensionsTakingIn(keep, identities, other.extensions ?? null),
    isLiving: keep.isLiving ?? other.isLiving ?? null,
    isPrivate: keep.isPrivate || (other.isPrivate ?? false),
    lineage: keep.lineage ?? other.lineage ?? null,
    primaryMediaId: keep.primaryMediaId ?? other.primaryMediaId ?? null,
    sex: keep.sex === "U" ? (other.sex ?? "U") : keep.sex,
  },
  secondLineage:
    keep.lineage && other.lineage && keep.lineage !== other.lineage
      ? other.lineage
      : null,
});

/**
 * Merges `otherId` into `keepId` as one undoable change. What the person
 * that stays does not know yet (sex, living, portrait) is taken over.
 */
export const mergePersons = (
  tx: Tx,
  snapshot: TreeSnapshot,
  keepId: string,
  otherId: string
): void => {
  const keep = snapshot.persons.get(keepId);
  const other = snapshot.persons.get(otherId);
  if (!keep || !other || keepId === otherId) {
    throw new Error("mergePersons needs two different existing persons");
  }
  if (areParentAndChild(snapshot, keepId, otherId)) {
    // One record would become its own parent.
    throw new Error("mergePersons cannot merge a parent with their child");
  }
  const links = new LinkMover(tx, snapshot);
  moveNames(tx, snapshot, keepId, otherId);
  moveParticipations(tx, snapshot, keepId, otherId);
  moveFamilies(tx, snapshot, links, keepId, otherId);
  moveAssociations(tx, snapshot, keepId, otherId);
  links.all("person", otherId, keepId);
  const { patch, secondLineage } = personTakingIn(
    keep,
    other,
    identitiesOf(other)
  );
  if (secondLineage) {
    addEvent(tx, {
      customLabel: SECOND_LINEAGE_LABEL,
      principalId: keepId,
      type: "custom",
      value: secondLineage,
    });
  }
  tx.update(persons, keepId, patch);
  if (snapshot.meta.get(META_KEYS.homePersonId) === otherId) {
    tx.setMeta(META_KEYS.homePersonId, keepId);
  }
  tx.repointDesigns(otherId, keepId);
  carryKeptApart(tx, snapshot, new Map([[otherId, keepId]]));
  tx.remove(persons, otherId);
};
