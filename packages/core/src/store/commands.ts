import { dateToColumns } from "../dates";
import type { HistoricalDate } from "../dates";
import { phoneticKeys } from "../phonetics";
import type { CropRect } from "../ports";
import {
  citationLinks,
  citations,
  eventParticipants,
  events,
  families,
  familyChildren,
  familyPartners,
  mediaItems,
  mediaLinks,
  personAssociations,
  personNames,
  persons,
  placeNames,
  places,
  posterDesigns,
  repositories,
  researchNotes,
  sources,
} from "../schema";
import type {
  NameForm,
  EventType,
  FamilyType,
  ParentRelation,
  ParticipantRole,
  Sex,
  TargetKind,
} from "../schema";
import { shownForm } from "../snapshot/name-order";
import type { PosterDesign } from "../snapshot/types";
import type { InsertValues, PatchValues, Tx } from "./tx";

/*
 * Composite write commands. Each takes a `Tx`, so several can be combined
 * into one atomic, undoable user action:
 *
 *   await store.write((tx) => {
 *     const child = addPerson(tx, { sex: "F", name: { given: "Anna" } });
 *     addChild(tx, familyId, child);
 *   });
 */

type NameFields = Omit<
  InsertValues<typeof personNames>,
  | "personId"
  | "soundexSurname"
  | "cologneSurname"
  | "soundexGiven"
  | "cologneGiven"
  | "dateValue"
>;
export type NameInput = NameFields & { date?: HistoricalDate | null };

/** The given name used for phonetic matching: call name, else first given. */
const matchGiven = (name: {
  callName?: string | null;
  given?: string | null;
}): string | null =>
  name.callName ?? name.given?.trim().split(/\s+/u)[0] ?? null;

/**
 * Phonetic keys work on Latin letters: a name in another script ("孔德庸")
 * is matched by its Latin form ("Kǒng Déyōng"), when it has one.
 */
export const phoneticColumns = (name: {
  callName?: string | null;
  given?: string | null;
  surname?: string | null;
  forms?: readonly NameForm[] | null;
}) => {
  const shown = shownForm(name, "latin");
  const surname = phoneticKeys(shown.surname);
  const given = phoneticKeys(matchGiven(shown));
  return {
    cologneGiven: given.cologne,
    cologneSurname: surname.cologne,
    soundexGiven: given.soundex,
    soundexSurname: surname.soundex,
  };
};

export const addName = (tx: Tx, personId: string, input: NameInput): string => {
  const { date, ...fields } = input;
  return tx.insert(personNames, {
    ...fields,
    ...phoneticColumns(fields),
    dateValue: dateToColumns(date ?? null).dateValue,
    personId,
  });
};

/**
 * Updates a name. Pass the complete set of name parts (not a sparse patch),
 * because the phonetic keys are derived from them.
 */
export const updateName = (tx: Tx, nameId: string, input: NameInput): void => {
  const { date, ...fields } = input;
  tx.update(personNames, nameId, {
    ...fields,
    ...phoneticColumns(fields),
    dateValue: dateToColumns(date ?? null).dateValue,
  });
};

export interface PersonInput {
  id?: string;
  sex?: Sex;
  isLiving?: boolean | null;
  isPrivate?: boolean;
  uid?: string | null;
  /** Name of the line this person founds. */
  lineage?: string | null;
  /** Shorthand for a single primary birth name. */
  name?: NameInput;
  names?: NameInput[];
}

export const addPerson = (tx: Tx, input: PersonInput = {}): string => {
  const { name, names, ...fields } = input;
  const personId = tx.insert(persons, fields);
  const all = [...(name ? [name] : []), ...(names ?? [])];
  for (const [index, entry] of all.entries()) {
    addName(tx, personId, {
      isPrimary: index === 0,
      sortOrder: index,
      ...entry,
    });
  }
  return personId;
};

export const updatePerson = (
  tx: Tx,
  personId: string,
  patch: PatchValues<typeof persons>
): void => {
  tx.update(persons, personId, patch);
};

/** Makes one name the primary one; the caller passes all name ids. */
export const setPrimaryName = (
  tx: Tx,
  nameIds: readonly string[],
  primaryId: string
): void => {
  for (const nameId of nameIds) {
    tx.update(personNames, nameId, { isPrimary: nameId === primaryId });
  }
};

export interface ParticipantInput {
  /** `null` for a witness known by name only (then set `personPhrase`). */
  personId: string | null;
  personPhrase?: string | null;
  age?: string | null;
  role?: ParticipantRole;
  roleDetail?: string | null;
  note?: string | null;
}

export interface EventInput {
  id?: string;
  type: EventType;
  customLabel?: string | null;
  date?: HistoricalDate | null;
  placeId?: string | null;
  value?: string | null;
  description?: string | null;
  cause?: string | null;
  isPrimary?: boolean;
  sortOrder?: number;
  /** Family events (marriage, divorce, …): the union they belong to. */
  familyId?: string | null;
  /** Shorthand: the person this individual event is about. */
  principalId?: string;
  participants?: ParticipantInput[];
}

export const addParticipant = (
  tx: Tx,
  eventId: string,
  input: ParticipantInput,
  sortOrder = 0
): string =>
  tx.insert(eventParticipants, {
    eventId,
    age: input.age,
    note: input.note,
    personId: input.personId,
    personPhrase: input.personPhrase,
    role: input.role ?? "principal",
    roleDetail: input.roleDetail,
    sortOrder,
  });

export const addEvent = (tx: Tx, input: EventInput): string => {
  const { date, principalId, participants, ...fields } = input;
  const eventId = tx.insert(events, {
    ...fields,
    ...dateToColumns(date ?? null),
  });
  const all: ParticipantInput[] = [
    ...(principalId ? [{ personId: principalId }] : []),
    ...(participants ?? []),
  ];
  for (const [index, participant] of all.entries()) {
    addParticipant(tx, eventId, participant, index);
  }
  if (input.type === "marriage" && input.familyId) {
    // A union of still unknown kind with a marriage event is a marriage.
    tx.updateMatching(
      families,
      { id: input.familyId, type: "unknown" },
      { type: "marriage" }
    );
  }
  return eventId;
};

export type EventPatch = Partial<
  Omit<EventInput, "id" | "principalId" | "participants">
>;

export const updateEvent = (
  tx: Tx,
  eventId: string,
  patch: EventPatch
): void => {
  const { date, ...fields } = patch;
  tx.update(events, eventId, {
    ...fields,
    ...(date === undefined ? {} : dateToColumns(date)),
  });
};

export const deleteEvent = (tx: Tx, eventId: string): void => {
  tx.remove(events, eventId);
  tx.removeMatching(eventParticipants, { eventId });
  tx.removeLinksTo("event", eventId);
};

export interface AssociationInput {
  /** The person named in the tie: the godparent, the friend. */
  associateId: string;
  role?: ParticipantRole;
  roleDetail?: string | null;
  sortOrder?: number;
}

/**
 * Ties `associateId` to `personId` outside the family: "`associateId` is
 * the `role` of `personId`" (GEDCOM `INDI.ASSO`).
 */
export const addAssociation = (
  tx: Tx,
  personId: string,
  input: AssociationInput
): string =>
  tx.insert(personAssociations, {
    associateId: input.associateId,
    personId,
    role: input.role ?? "other",
    roleDetail: input.roleDetail ?? null,
    sortOrder: input.sortOrder ?? 0,
  });

export interface FamilyInput {
  id?: string;
  type?: FamilyType;
  partner1Id?: string | null;
  partner2Id?: string | null;
}

export const addPartner = (
  tx: Tx,
  familyId: string,
  personId: string,
  slot: 1 | 2
): string => tx.insert(familyPartners, { familyId, personId, slot });

export const addFamily = (tx: Tx, input: FamilyInput = {}): string => {
  const { partner1Id, partner2Id, ...fields } = input;
  const familyId = tx.insert(families, fields);
  if (partner1Id) {
    addPartner(tx, familyId, partner1Id, 1);
  }
  if (partner2Id) {
    addPartner(tx, familyId, partner2Id, 2);
  }
  return familyId;
};

export interface ChildOptions {
  relationToPartner1?: ParentRelation;
  relationToPartner2?: ParentRelation;
  sortOrder?: number;
}

export const addChild = (
  tx: Tx,
  familyId: string,
  childId: string,
  options: ChildOptions = {}
): string => tx.insert(familyChildren, { childId, familyId, ...options });

export const deleteFamily = (tx: Tx, familyId: string): void => {
  tx.remove(families, familyId);
  const byFamily = { params: [familyId], sql: "family_id = ?" };
  tx.removeWhere(familyPartners, byFamily);
  tx.removeWhere(citationLinks, {
    params: [familyId],
    sql: `target_kind = 'family_child'
      AND target_id IN (SELECT id FROM family_children WHERE family_id = ?)`,
  });
  tx.removeWhere(familyChildren, byFamily);
  tx.removeWhere(eventParticipants, {
    params: [familyId],
    sql: "event_id IN (SELECT id FROM events WHERE family_id = ?)",
  });
  tx.removeWhere(events, byFamily);
  tx.removeLinksTo("family", familyId);
};

/**
 * Deletes a person with everything that only exists for them: names, event
 * participations, their own (principal) events, family memberships, links.
 * Unions stay, so the partner and children keep their structure.
 */
export const deletePerson = (tx: Tx, personId: string): void => {
  const byPerson = { params: [personId], sql: "person_id = ?" };
  // Events where this person is the only principal die with the person.
  tx.removeWhere(events, {
    params: [personId, personId],
    sql: `family_id IS NULL
      AND id IN (SELECT event_id FROM event_participants
        WHERE person_id = ? AND role = 'principal' AND deleted_at IS NULL)
      AND id NOT IN (SELECT event_id FROM event_participants
        WHERE person_id <> ? AND role = 'principal' AND deleted_at IS NULL)`,
  });
  tx.removeWhere(eventParticipants, byPerson);
  tx.removeWhere(eventParticipants, {
    sql: "event_id IN (SELECT id FROM events WHERE deleted_at IS NOT NULL)",
    params: [],
  });
  tx.removeWhere(personNames, byPerson);
  tx.removeWhere(personAssociations, byPerson);
  tx.removeWhere(personAssociations, {
    params: [personId],
    sql: "associate_id = ?",
  });
  tx.removeWhere(familyPartners, byPerson);
  tx.removeWhere(citationLinks, {
    params: [personId],
    sql: `target_kind = 'family_child'
      AND target_id IN (SELECT id FROM family_children WHERE child_id = ?)`,
  });
  tx.removeWhere(familyChildren, { params: [personId], sql: "child_id = ?" });
  tx.removeLinksTo("person", personId);
  // A poster around them shows no one now; one of everyone still does.
  const everyone: PosterDesign["part"] = "everyone";
  tx.removeWhere(posterDesigns, {
    params: [personId, everyone],
    sql: "person_id = ? AND part <> ?",
  });
  tx.remove(persons, personId);
};

export type PlaceInput = Omit<InsertValues<typeof places>, "extensions">;

export const addPlace = (tx: Tx, input: PlaceInput): string =>
  tx.insert(places, input);

export const addPlaceName = (
  tx: Tx,
  placeId: string,
  input: {
    name: string;
    language?: string | null;
    date?: HistoricalDate | null;
  }
): string =>
  tx.insert(placeNames, {
    language: input.language,
    name: input.name,
    placeId,
    ...dateToColumns(input.date ?? null),
  });

/** Deletes a place; child places move up to its parent, events lose it. */
export const deletePlace = (
  tx: Tx,
  placeId: string,
  parentId: string | null
): void => {
  tx.updateMatching(places, { parentId: placeId }, { parentId });
  tx.updateMatching(events, { placeId }, { placeId: null });
  tx.removeMatching(placeNames, { placeId });
  tx.removeLinksTo("place", placeId);
  tx.remove(places, placeId);
};

export const addRepository = (
  tx: Tx,
  input: InsertValues<typeof repositories>
): string => tx.insert(repositories, input);

export const addSource = (
  tx: Tx,
  input: InsertValues<typeof sources>
): string => tx.insert(sources, input);

export interface CitationTarget {
  kind: TargetKind;
  id: string;
}

export interface CitationInput extends Omit<
  InsertValues<typeof citations>,
  "dateValue" | "dateSortMin" | "dateSortMax"
> {
  date?: HistoricalDate | null;
  /** Records this finding is evidence for. */
  targets?: CitationTarget[];
}

export const linkCitation = (
  tx: Tx,
  citationId: string,
  target: CitationTarget
): string =>
  tx.insert(citationLinks, {
    citationId,
    targetId: target.id,
    targetKind: target.kind,
  });

export const addCitation = (tx: Tx, input: CitationInput): string => {
  const { date, targets, ...fields } = input;
  const citationId = tx.insert(citations, {
    ...fields,
    ...dateToColumns(date ?? null),
  });
  for (const target of targets ?? []) {
    linkCitation(tx, citationId, target);
  }
  return citationId;
};

export const updateCitation = (
  tx: Tx,
  citationId: string,
  patch: Partial<Omit<CitationInput, "id" | "targets">>
): void => {
  const { date, ...fields } = patch;
  tx.update(citations, citationId, {
    ...fields,
    ...(date === undefined ? {} : dateToColumns(date)),
  });
};

export const deleteCitation = (tx: Tx, citationId: string): void => {
  tx.removeMatching(citationLinks, { citationId });
  tx.removeLinksTo("citation", citationId);
  tx.remove(citations, citationId);
};

export const deleteSource = (tx: Tx, sourceId: string): void => {
  tx.removeWhere(citationLinks, {
    params: [sourceId],
    sql: "citation_id IN (SELECT id FROM citations WHERE source_id = ?)",
  });
  // The scans and the notes of its citations let go of them as well.
  for (const table of [mediaLinks, researchNotes]) {
    tx.removeWhere(table, {
      params: [sourceId],
      sql: "target_kind = 'citation' AND target_id IN (SELECT id FROM citations WHERE source_id = ?)",
    });
  }
  tx.removeWhere(citations, { params: [sourceId], sql: "source_id = ?" });
  tx.removeLinksTo("source", sourceId);
  tx.remove(sources, sourceId);
};

/** Deletes an archive; its sources stay but lose the reference. */
export const deleteRepository = (tx: Tx, repositoryId: string): void => {
  tx.updateMatching(sources, { repositoryId }, { repositoryId: null });
  tx.removeLinksTo("repository", repositoryId);
  tx.remove(repositories, repositoryId);
};

export const addNote = (tx: Tx, target: CitationTarget, body: string): string =>
  tx.insert(researchNotes, {
    body,
    targetId: target.id,
    targetKind: target.kind,
  });

export const linkMedia = (
  tx: Tx,
  mediaId: string,
  target: CitationTarget,
  options: {
    cropRect?: CropRect | null;
    caption?: string | null;
    sortOrder?: number;
  } = {}
): string =>
  tx.insert(mediaLinks, {
    ...options,
    mediaId,
    targetId: target.id,
    targetKind: target.kind,
  });

/**
 * Takes a file off a record. A person whose portrait it was has none
 * after: the portrait is one of the person's own files.
 */
export const removeMediaLink = (
  tx: Tx,
  link: Pick<
    typeof mediaLinks.$inferSelect,
    "id" | "mediaId" | "targetId" | "targetKind"
  >
): void => {
  tx.remove(mediaLinks, link.id);
  if (link.targetKind === "person") {
    tx.updateMatching(
      persons,
      { id: link.targetId, primaryMediaId: link.mediaId },
      { primaryMediaId: null }
    );
  }
};

/** Deletes the catalogue entry; the file itself is pruned separately. */
export const deleteMedia = (tx: Tx, mediaId: string): void => {
  tx.removeMatching(mediaLinks, { mediaId });
  tx.updateMatching(
    persons,
    { primaryMediaId: mediaId },
    { primaryMediaId: null }
  );
  tx.removeLinksTo("media", mediaId);
  // Derivatives (playback copies) have no life without their original.
  tx.removeMatching(mediaItems, { derivedFromId: mediaId });
  tx.remove(mediaItems, mediaId);
};
