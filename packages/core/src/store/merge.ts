import { carryKeptApart } from "../duplicates/apart";
import { identityOf } from "../ids";
import type { Identified } from "../ids";
import {
  citationLinks,
  eventParticipants,
  familyChildren,
  familyPartners,
  mediaLinks,
  personAssociations,
  personNames,
  persons,
  posterDesigns,
  researchNotes,
} from "../schema";
import type { GedcomExtensionNode, TargetKind } from "../schema";
import { targetKey } from "../snapshot/types";
import type { Person, TreeSnapshot } from "../snapshot/types";
import { addEvent } from "./commands";
import { META_KEYS } from "./store";
import type { PatchValues, Tx } from "./tx";

/*
 * Two records of the same person become one. Nothing that was recorded is
 * thrown away: names, events, families, findings, notes and media of the
 * duplicate move to the person that stays; only links that would then exist
 * twice are dropped. Events are not compared here, so two births remain two
 * births; `mergeDuplicate` is what settles them, and the relatives.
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
  const taken = new Set(
    (snapshot.participationsByPerson.get(keepId) ?? []).map(
      (entry) => `${entry.eventId}:${entry.role}`
    )
  );
  for (const entry of snapshot.participationsByPerson.get(otherId) ?? []) {
    if (taken.has(`${entry.eventId}:${entry.role}`)) {
      tx.remove(eventParticipants, entry.id);
    } else {
      tx.update(eventParticipants, entry.id, { personId: keepId });
    }
  }
};

const tieKey = (holder: string, named: string, role: string): string =>
  `${holder}:${named}:${role}`;

/**
 * Ties held by and naming the duplicate move over. A tie between the two
 * would name the person itself, and a tie the person that stays already
 * has with the same role would exist twice: both are dropped.
 */
const moveAssociations = (
  tx: Tx,
  snapshot: TreeSnapshot,
  keepId: string,
  otherId: string
): void => {
  const taken = new Set(
    [
      ...(snapshot.associationsByPerson.get(keepId) ?? []),
      ...(snapshot.associationsByAssociate.get(keepId) ?? []),
    ].map((tie) => tieKey(tie.personId, tie.associateId, tie.role))
  );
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
    const key = tieKey(personId, associateId, tie.role);
    if (personId === associateId || taken.has(key)) {
      tx.remove(personAssociations, tie.id);
    } else {
      taken.add(key);
      tx.update(personAssociations, tie.id, { associateId, personId });
    }
  }
};

/** Moves the citations of one row to another; one already there stays. */
const moveCitations = (
  tx: Tx,
  snapshot: TreeSnapshot,
  kind: TargetKind,
  fromId: string,
  toId: string
): void => {
  const cited = new Set(
    (snapshot.citationLinksByTarget.get(targetKey(kind, toId)) ?? []).map(
      (link) => link.citationId
    )
  );
  for (const link of snapshot.citationLinksByTarget.get(
    targetKey(kind, fromId)
  ) ?? []) {
    if (cited.has(link.citationId)) {
      tx.remove(citationLinks, link.id);
    } else {
      tx.update(citationLinks, link.id, { targetId: toId });
    }
  }
};

const moveFamilies = (
  tx: Tx,
  snapshot: TreeSnapshot,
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
      child.id,
    ])
  );
  for (const child of snapshot.familiesByChild.get(otherId) ?? []) {
    const kept = childIn.get(child.familyId);
    if (kept) {
      // The citations of the parentage stay, at the row that is kept.
      moveCitations(tx, snapshot, "family_child", child.id, kept);
      tx.remove(familyChildren, child.id);
    } else {
      tx.update(familyChildren, child.id, { childId: keepId });
    }
  }
};

/** Moves citations, media and notes; a link already there stays once. */
export const moveLinks = (
  tx: Tx,
  snapshot: TreeSnapshot,
  kind: TargetKind,
  keepId: string,
  otherId: string
): void => {
  const from = targetKey(kind, otherId);
  const to = targetKey(kind, keepId);
  moveCitations(tx, snapshot, kind, otherId, keepId);
  const shown = new Set(
    (snapshot.mediaLinksByTarget.get(to) ?? []).map((link) => link.mediaId)
  );
  for (const link of snapshot.mediaLinksByTarget.get(from) ?? []) {
    if (shown.has(link.mediaId)) {
      tx.remove(mediaLinks, link.id);
    } else {
      tx.update(mediaLinks, link.id, { targetId: keepId });
    }
  }
  for (const note of snapshot.notesByTarget.get(from) ?? []) {
    tx.update(researchNotes, note.id, { targetId: keepId });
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
  moveNames(tx, snapshot, keepId, otherId);
  moveParticipations(tx, snapshot, keepId, otherId);
  moveFamilies(tx, snapshot, keepId, otherId);
  moveAssociations(tx, snapshot, keepId, otherId);
  moveLinks(tx, snapshot, "person", keepId, otherId);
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
  tx.updateMatching(posterDesigns, { personId: otherId }, { personId: keepId });
  carryKeptApart(tx, snapshot, new Map([[otherId, keepId]]));
  tx.remove(persons, otherId);
};
