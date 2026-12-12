import { isNull, ne } from "drizzle-orm";

import type { UrahnDb } from "../db/client";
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
  repositories,
  researchNotes,
  sources,
  treeMeta,
} from "../schema";
import { MERGE_BASES_META_KEY } from "../tree-merge/base";
import type { NameScript } from "./name-order";
import { inLifeOrder } from "./order";
import { targetKey } from "./types";
import type { PersonName, TreeRows, TreeSnapshot } from "./types";

const byId = <T extends { id: string }>(rows: readonly T[]): Map<string, T> => {
  const map = new Map<string, T>();
  for (const row of rows) {
    map.set(row.id, row);
  }
  return map;
};

const groupBy = <T, K>(
  rows: readonly T[],
  keyOf: (row: T) => K | null | undefined
): Map<K, T[]> => {
  const map = new Map<K, T[]>();
  for (const row of rows) {
    const key = keyOf(row);
    if (key === null || key === undefined) {
      continue;
    }
    const list = map.get(key);
    if (list) {
      list.push(row);
    } else {
      map.set(key, [row]);
    }
  }
  return map;
};

const bySortOrder = (a: { sortOrder: number }, b: { sortOrder: number }) =>
  a.sortOrder - b.sortOrder;

const byName = (a: PersonName, b: PersonName): number =>
  Number(b.isPrimary) - Number(a.isPrimary) || a.sortOrder - b.sortOrder;

const byEventDate = (
  a: { dateSortMin: number | null; sortOrder: number },
  b: { dateSortMin: number | null; sortOrder: number }
): number =>
  (a.dateSortMin ?? Number.MAX_SAFE_INTEGER) -
    (b.dateSortMin ?? Number.MAX_SAFE_INTEGER) || a.sortOrder - b.sortOrder;

/** Builds the indexed snapshot from plain rows. Dangling rows are dropped. */
export const buildSnapshot = (
  rows: TreeRows,
  nameScript: NameScript = "as-entered"
): TreeSnapshot => {
  const personMap = byId(rows.persons);
  const familyMap = byId(rows.families);
  const eventMap = byId(rows.events);

  const names = rows.names.filter((name) => personMap.has(name.personId));
  const partners = rows.familyPartners
    .filter((row) => familyMap.has(row.familyId) && personMap.has(row.personId))
    .toSorted((a, b) => a.slot - b.slot);
  const children = rows.familyChildren
    .filter((row) => familyMap.has(row.familyId) && personMap.has(row.childId))
    .toSorted(bySortOrder);
  const participants = rows.eventParticipants
    .filter(
      (row) =>
        eventMap.has(row.eventId) &&
        (row.personId === null || personMap.has(row.personId))
    )
    .toSorted(bySortOrder);
  const associations = rows.associations
    .filter(
      (row) => personMap.has(row.personId) && personMap.has(row.associateId)
    )
    .toSorted(bySortOrder);
  const sortedEvents = rows.events.toSorted(byEventDate);

  const familiesByPartner = new Map<string, string[]>();
  for (const partner of partners) {
    const list = familiesByPartner.get(partner.personId) ?? [];
    if (!list.includes(partner.familyId)) {
      list.push(partner.familyId);
    }
    familiesByPartner.set(partner.personId, list);
  }

  return inLifeOrder({
    associationsByAssociate: groupBy(associations, (row) => row.associateId),
    associationsByPerson: groupBy(associations, (row) => row.personId),
    childrenByFamily: groupBy(children, (row) => row.familyId),
    citationLinksByCitation: groupBy(
      rows.citationLinks,
      (row) => row.citationId
    ),
    citationLinksByTarget: groupBy(rows.citationLinks, (row) =>
      targetKey(row.targetKind, row.targetId)
    ),
    citations: byId(rows.citations),
    citationsBySource: groupBy(rows.citations, (row) => row.sourceId),
    events: eventMap,
    eventsByFamily: groupBy(sortedEvents, (row) => row.familyId),
    eventsByPlace: groupBy(sortedEvents, (row) => row.placeId),
    families: familyMap,
    familiesByChild: groupBy(children, (row) => row.childId),
    familiesByPartner,
    media: byId(rows.media),
    mediaLinksByMedia: groupBy(rows.mediaLinks, (row) => row.mediaId),
    mediaLinksByTarget: groupBy(rows.mediaLinks.toSorted(bySortOrder), (row) =>
      targetKey(row.targetKind, row.targetId)
    ),
    meta: new Map(rows.meta.map((row) => [row.key, row.value])),
    nameScript,
    names: byId(names),
    namesByPerson: groupBy(names.toSorted(byName), (row) => row.personId),
    notes: byId(rows.notes),
    notesByTarget: groupBy(rows.notes, (row) =>
      targetKey(row.targetKind, row.targetId)
    ),
    participantsByEvent: groupBy(participants, (row) => row.eventId),
    participationsByPerson: groupBy(participants, (row) => row.personId),
    partnersByFamily: groupBy(partners, (row) => row.familyId),
    persons: personMap,
    placeChildren: groupBy(
      rows.places.toSorted((a, b) => a.name.localeCompare(b.name)),
      (row) => row.parentId
    ),
    placeNamesByPlace: groupBy(rows.placeNames, (row) => row.placeId),
    places: byId(rows.places),
    repositories: byId(rows.repositories),
    sources: byId(rows.sources),
    sourcesByRepository: groupBy(rows.sources, (row) => row.repositoryId),
  });
};

/** Reads all live rows. One query per table, issued concurrently. */
export const loadRows = async (db: UrahnDb): Promise<TreeRows> => {
  const [
    meta,
    personRows,
    names,
    familyRows,
    partnerRows,
    childRows,
    eventRows,
    participantRows,
    associationRows,
    placeRows,
    placeNameRows,
    repositoryRows,
    sourceRows,
    citationRows,
    citationLinkRows,
    notes,
    media,
    mediaLinkRows,
  ] = await Promise.all([
    // The stands a project keeps are large and read only where they are
    // used (tree-merge/remember.ts), never carried in a snapshot.
    db
      .select({ key: treeMeta.key, value: treeMeta.value })
      .from(treeMeta)
      .where(ne(treeMeta.key, MERGE_BASES_META_KEY)),
    db.select().from(persons).where(isNull(persons.deletedAt)),
    db.select().from(personNames).where(isNull(personNames.deletedAt)),
    db.select().from(families).where(isNull(families.deletedAt)),
    db.select().from(familyPartners).where(isNull(familyPartners.deletedAt)),
    db.select().from(familyChildren).where(isNull(familyChildren.deletedAt)),
    db.select().from(events).where(isNull(events.deletedAt)),
    db
      .select()
      .from(eventParticipants)
      .where(isNull(eventParticipants.deletedAt)),
    db
      .select()
      .from(personAssociations)
      .where(isNull(personAssociations.deletedAt)),
    db.select().from(places).where(isNull(places.deletedAt)),
    db.select().from(placeNames).where(isNull(placeNames.deletedAt)),
    db.select().from(repositories).where(isNull(repositories.deletedAt)),
    db.select().from(sources).where(isNull(sources.deletedAt)),
    db.select().from(citations).where(isNull(citations.deletedAt)),
    db.select().from(citationLinks).where(isNull(citationLinks.deletedAt)),
    db.select().from(researchNotes).where(isNull(researchNotes.deletedAt)),
    db.select().from(mediaItems).where(isNull(mediaItems.deletedAt)),
    db.select().from(mediaLinks).where(isNull(mediaLinks.deletedAt)),
  ]);
  return {
    associations: associationRows,
    citationLinks: citationLinkRows,
    citations: citationRows,
    eventParticipants: participantRows,
    events: eventRows,
    families: familyRows,
    familyChildren: childRows,
    familyPartners: partnerRows,
    media,
    mediaLinks: mediaLinkRows,
    meta,
    names,
    notes,
    persons: personRows,
    placeNames: placeNameRows,
    places: placeRows,
    repositories: repositoryRows,
    sources: sourceRows,
  };
};

export const loadSnapshot = async (db: UrahnDb): Promise<TreeSnapshot> =>
  buildSnapshot(await loadRows(db));

/** The same tree with names shown in another script; nothing is rebuilt. */
export const withNameScript = (
  snapshot: TreeSnapshot,
  nameScript: NameScript
): TreeSnapshot =>
  snapshot.nameScript === nameScript ? snapshot : { ...snapshot, nameScript };
