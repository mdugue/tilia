import { identityOf } from "../../ids";
import type { GedcomExtensionNode, TargetKind } from "../../schema";
import type { Citation, LifeEvent, TreeSnapshot } from "../../snapshot/types";
import { openTreeStore } from "../../store/store";
import type { TreeStore } from "../../store/store";
import { createBunSqliteTestAdapter } from "../../testing";
import { importGedcom } from "../index.ts";
import type {
  GedcomImportOptions,
  GedcomImportReport,
  GedcomNode,
} from "../index.ts";
import { parseStoredNode, parseStoredNodes } from "../shared/meta.ts";

/** Fixed export time, so two exports of the same tree are byte-identical. */
export const fixedNow = (): Date => new Date(Date.UTC(2026, 0, 2, 3, 4, 5));

const UID_LINE = /^1 _?UID .*\n/gmu;

/** The text of an export without its `UID` lines, for tests about other parts. */
export const withoutUids = (text: string): string =>
  text.replaceAll(UID_LINE, "");

export const encode = (text: string): Uint8Array =>
  new TextEncoder().encode(text);

export interface Imported {
  store: TreeStore;
  report: GedcomImportReport;
  snapshot: TreeSnapshot;
}

export const importBytes = async (
  bytes: Uint8Array,
  options?: GedcomImportOptions
): Promise<Imported> => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const report = await importGedcom({ store }, bytes, options);
  return { report, snapshot: await store.snapshot(), store };
};

export const importText = async (
  text: string,
  options?: GedcomImportOptions
): Promise<Imported> => await importBytes(encode(text), options);

const byId = (left: { id: string }, right: { id: string }): number =>
  left.id.localeCompare(right.id);

const sorted = <T extends { id: string }>(rows: Iterable<T> | undefined): T[] =>
  [...(rows ?? [])].toSorted(byId);

const bySortOrder = <T extends { id: string; sortOrder: number }>(
  rows: Iterable<T> | undefined
): T[] =>
  [...(rows ?? [])].toSorted(
    (left, right) => left.sortOrder - right.sortOrder || byId(left, right)
  );

const bySha = <T extends { sha256: string }>(rows: Iterable<T>): T[] =>
  [...rows].toSorted((left, right) => left.sha256.localeCompare(right.sha256));

const keysOf = (
  rows: Iterable<{ id: string }>,
  prefix: string
): Map<string, string> =>
  new Map(sorted(rows).map((row, index) => [row.id, `${prefix}${index + 1}`]));

/** All record ids a tree carries from the file it was imported from. */
export const xrefsOf = (snapshot: TreeSnapshot): Set<string> => {
  const xrefs = new Set<string>();
  const groups: Iterable<{ gedcomXref: string | null }>[] = [
    snapshot.persons.values(),
    snapshot.families.values(),
    snapshot.sources.values(),
    snapshot.repositories.values(),
    snapshot.media.values(),
    snapshot.notes.values(),
    snapshot.places.values(),
  ];
  for (const rows of groups) {
    for (const row of rows) {
      if (row.gedcomXref) {
        xrefs.add(row.gedcomXref);
      }
    }
  }
  return xrefs;
};

const GENERATED_HEADER_TAGS = new Set([
  "GEDC",
  "CHAR",
  "SOUR",
  "DATE",
  "SUBM",
  "SCHMA",
  "FILE",
  "_HOME",
  "_ROOT",
]);

const headerChildren = (snapshot: TreeSnapshot): GedcomNode[] =>
  (parseStoredNode(snapshot.meta.get("gedcom_header"))?.children ?? []).filter(
    (child) => !GENERATED_HEADER_TAGS.has(child.tag)
  );

export const extraRecordsOf = (snapshot: TreeSnapshot): GedcomNode[] =>
  parseStoredNodes(snapshot.meta.get("gedcom_extra_records"));

const ext = (value: GedcomExtensionNode[] | null): GedcomExtensionNode[] =>
  value ?? [];

const findByXref = <T extends { gedcomXref: string | null }>(
  rows: Iterable<T>,
  xref: string
): T => {
  for (const row of rows) {
    if (row.gedcomXref === xref) {
      return row;
    }
  }
  throw new Error(`No record ${xref}`);
};

/**
 * An id-free description of a whole tree, for comparing two imports.
 * Records are named by their position; xrefs are compared only where the
 * reference tree (`knownXrefs`) had them.
 */
export const describeTree = (
  snapshot: TreeSnapshot,
  knownXrefs: ReadonlySet<string> = xrefsOf(snapshot)
): unknown => {
  const personKeys = keysOf(snapshot.persons.values(), "P");
  const familyKeys = keysOf(snapshot.families.values(), "F");
  const sourceKeys = keysOf(snapshot.sources.values(), "S");
  const repositoryKeys = keysOf(snapshot.repositories.values(), "R");
  const xref = (value: string | null): string | null =>
    value && knownXrefs.has(value) ? value : null;

  const placePath = (placeId: string | null): string | null => {
    const names: string[] = [];
    let current = placeId ? snapshot.places.get(placeId) : undefined;
    while (current) {
      names.push(current.name);
      current = current.parentId
        ? snapshot.places.get(current.parentId)
        : undefined;
    }
    return names.length > 0 ? names.join(" < ") : null;
  };

  const notes = (kind: TargetKind, id: string) =>
    sorted(snapshot.notesByTarget.get(`${kind}:${id}`)).map((note) => ({
      body: note.body,
      extensions: ext(note.extensions),
      xref: xref(note.gedcomXref),
    }));

  const media = (kind: TargetKind, id: string) =>
    bySortOrder(snapshot.mediaLinksByTarget.get(`${kind}:${id}`)).map(
      (link) => ({
        caption: link.caption,
        cropRect: link.cropRect,
        extensions: ext(link.extensions),
        sha256: snapshot.media.get(link.mediaId)?.sha256,
      })
    );

  const citation = (row: Citation) => ({
    dateValue: row.dateValue,
    extensions: ext(row.extensions),
    linkCount: snapshot.citationLinksByCitation.get(row.id)?.length ?? 0,
    media: media("citation", row.id),
    note: row.note,
    notes: notes("citation", row.id),
    page: row.page,
    quality: row.quality,
    source: sourceKeys.get(row.sourceId),
    sourceKind: row.sourceKind,
    transcription: row.transcription,
    transcriptionStatus: row.transcriptionStatus,
    url: row.url,
  });

  const citations = (kind: TargetKind, id: string) =>
    sorted(snapshot.citationLinksByTarget.get(`${kind}:${id}`)).map((link) => {
      const row = snapshot.citations.get(link.citationId);
      return row ? { ...citation(row), informant: link.informant } : null;
    });

  const attachments = (kind: TargetKind, id: string) => ({
    citations: citations(kind, id),
    media: media(kind, id),
    notes: notes(kind, id),
  });

  const event = (row: LifeEvent) => ({
    ...attachments("event", row.id),
    address: row.address,
    agency: row.agency,
    cause: row.cause,
    customLabel: row.customLabel,
    dateSortMax: row.dateSortMax,
    dateSortMin: row.dateSortMin,
    dateValue: row.dateValue,
    description: row.description,
    extensions: ext(row.extensions),
    gedcomTag: row.gedcomTag,
    isNegated: row.isNegated,
    isPrimary: row.isPrimary,
    participants: bySortOrder(snapshot.participantsByEvent.get(row.id)).map(
      (participant) => ({
        age: participant.age,
        extensions: ext(participant.extensions),
        note: participant.note,
        person: participant.personId
          ? personKeys.get(participant.personId)
          : null,
        personPhrase: participant.personPhrase,
        role: participant.role,
        roleDetail: participant.roleDetail,
      })
    ),
    place: placePath(row.placeId),
    type: row.type,
    uid: row.uid,
    value: row.value,
  });

  const personEvents = (personId: string) =>
    bySortOrder(
      (snapshot.participationsByPerson.get(personId) ?? [])
        .filter((participant) => participant.role === "principal")
        .map((participant) => snapshot.events.get(participant.eventId))
        .filter((row) => row !== undefined)
        .filter((row) => row.familyId === null)
    ).map(event);

  return {
    extraRecords: extraRecordsOf(snapshot).filter(
      (record) => record.tag !== "SUBM"
    ),
    families: sorted(snapshot.families.values()).map((family) => ({
      ...attachments("family", family.id),
      children: bySortOrder(snapshot.childrenByFamily.get(family.id)).map(
        (child) => ({
          child: personKeys.get(child.childId),
          citations: citations("family_child", child.id),
          extensions: ext(child.extensions),
          relationToPartner1: child.relationToPartner1,
          relationToPartner2: child.relationToPartner2,
        })
      ),
      events: bySortOrder(snapshot.eventsByFamily.get(family.id)).map(event),
      extensions: ext(family.extensions),
      key: familyKeys.get(family.id),
      partners: (snapshot.partnersByFamily.get(family.id) ?? []).map(
        (partner) => `${partner.slot}:${personKeys.get(partner.personId)}`
      ),
      type: family.type,
      uid: identityOf(family),
      xref: xref(family.gedcomXref),
    })),
    header: headerChildren(snapshot),
    home: personKeys.get(snapshot.meta.get("home_person_id") ?? ""),
    media: bySha(snapshot.media.values()).map((item) => ({
      ...attachments("media", item.id),
      byteSize: item.byteSize,
      dateValue: item.dateValue,
      description: item.description,
      extensions: ext(item.extensions),
      fileExtension: item.fileExtension,
      height: item.height,
      mimeType: item.mimeType,
      originalName: item.originalName,
      sha256: item.sha256,
      title: item.title,
      transcription: item.transcription,
      transcriptionStatus: item.transcriptionStatus,
      uid: identityOf(item),
      width: item.width,
      xref: xref(item.gedcomXref),
    })),
    persons: sorted(snapshot.persons.values()).map((person) => ({
      ...attachments("person", person.id),
      associations: bySortOrder(
        snapshot.associationsByPerson.get(person.id)
      ).map((tie) => ({
        associate: personKeys.get(tie.associateId),
        extensions: ext(tie.extensions),
        role: tie.role,
        roleDetail: tie.roleDetail,
      })),
      events: personEvents(person.id),
      extensions: ext(person.extensions),
      isLiving: person.isLiving,
      isPrivate: person.isPrivate,
      key: personKeys.get(person.id),
      names: (snapshot.namesByPerson.get(person.id) ?? []).map((name) => ({
        ...attachments("name", name.id),
        callName: name.callName,
        cologneGiven: name.cologneGiven,
        cologneSurname: name.cologneSurname,
        dateValue: name.dateValue,
        extensions: ext(name.extensions),
        given: name.given,
        isPrimary: name.isPrimary,
        language: name.language,
        nickname: name.nickname,
        prefix: name.prefix,
        soundexSurname: name.soundexSurname,
        suffix: name.suffix,
        surname: name.surname,
        surnamePrefix: name.surnamePrefix,
        type: name.type,
      })),
      primaryMedia: snapshot.media.get(person.primaryMediaId ?? "")?.sha256,
      sex: person.sex,
      uid: identityOf(person),
      xref: xref(person.gedcomXref),
    })),
    places: [...snapshot.places.values()]
      .map((place) => ({
        ...attachments("place", place.id),
        extensions: ext(place.extensions),
        names: sorted(snapshot.placeNamesByPlace.get(place.id)).map((name) => ({
          dateValue: name.dateValue,
          language: name.language,
          name: name.name,
        })),
        uid: identityOf(place),
        xref: xref(place.gedcomXref),
        govId: place.govId,
        lat: place.lat,
        lng: place.lng,
        path: placePath(place.id),
        type: place.type,
      }))
      .toSorted((left, right) =>
        (left.path ?? "").localeCompare(right.path ?? "")
      ),
    repositories: sorted(snapshot.repositories.values()).map((repository) => ({
      ...attachments("repository", repository.id),
      address: repository.address,
      email: repository.email,
      extensions: ext(repository.extensions),
      key: repositoryKeys.get(repository.id),
      name: repository.name,
      note: repository.note,
      phone: repository.phone,
      uid: identityOf(repository),
      url: repository.url,
      xref: xref(repository.gedcomXref),
    })),
    sources: sorted(snapshot.sources.values()).map((source) => ({
      ...attachments("source", source.id),
      abbreviation: source.abbreviation,
      author: source.author,
      callNumber: source.callNumber,
      extensions: ext(source.extensions),
      key: sourceKeys.get(source.id),
      note: source.note,
      publication: source.publication,
      repository: repositoryKeys.get(source.repositoryId ?? ""),
      text: source.text,
      title: source.title,
      type: source.type,
      uid: identityOf(source),
      xref: xref(source.gedcomXref),
    })),
  };
};

/** Every tag used anywhere in a list of records. */
export const tagsOf = (records: readonly GedcomNode[]): Set<string> => {
  const tags = new Set<string>();
  const pending = [...records];
  for (let current = pending.pop(); current; current = pending.pop()) {
    tags.add(current.tag);
    pending.push(...current.children);
  }
  return tags;
};

/** Lookups by the record ids of the imported file, for readable tests. */
export const lookups = (snapshot: TreeSnapshot) => {
  const person = (xref: string) => findByXref(snapshot.persons.values(), xref);
  const family = (xref: string) => findByXref(snapshot.families.values(), xref);
  const names = (xref: string) =>
    snapshot.namesByPerson.get(person(xref).id) ?? [];
  const eventsOf = (xref: string): LifeEvent[] =>
    bySortOrder(
      (snapshot.participationsByPerson.get(person(xref).id) ?? [])
        .filter((participant) => participant.role === "principal")
        .map((participant) => snapshot.events.get(participant.eventId))
        .filter((row) => row !== undefined)
        .filter((row) => row.familyId === null)
    );
  const familyEvents = (xref: string): LifeEvent[] =>
    bySortOrder(snapshot.eventsByFamily.get(family(xref).id));
  const participants = (event: LifeEvent) =>
    bySortOrder(snapshot.participantsByEvent.get(event.id)).map((row) => ({
      person: row.personId
        ? (snapshot.persons.get(row.personId)?.gedcomXref ?? null)
        : null,
      personPhrase: row.personPhrase,
      role: row.role,
      roleDetail: row.roleDetail,
    }));
  const placePath = (placeId: string | null): string[] => {
    const path: string[] = [];
    let current = placeId ? snapshot.places.get(placeId) : undefined;
    while (current) {
      path.push(current.name);
      current = current.parentId
        ? snapshot.places.get(current.parentId)
        : undefined;
    }
    return path;
  };
  const children = (xref: string) =>
    bySortOrder(snapshot.childrenByFamily.get(family(xref).id)).map((row) => ({
      child: snapshot.persons.get(row.childId)?.gedcomXref,
      extensions: row.extensions,
      relations: [row.relationToPartner1, row.relationToPartner2],
    }));
  const partners = (xref: string) =>
    (snapshot.partnersByFamily.get(family(xref).id) ?? []).map(
      (row) => `${row.slot}:${snapshot.persons.get(row.personId)?.gedcomXref}`
    );
  return {
    children,
    eventsOf,
    family,
    familyEvents,
    names,
    participants,
    partners,
    person,
    placePath,
    source: (xref: string) => findByXref(snapshot.sources.values(), xref),
  };
};
