import { dateToColumns } from "../../dates";
import type { HistoricalDate } from "../../dates";
import type { CropRect } from "../../ports";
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
} from "../../schema";
import { phoneticColumns } from "../../store/commands";
import type {
  AssociationInput,
  ChildOptions,
  CitationInput,
  CitationTarget,
  EventInput,
  FamilyInput,
  NameInput,
  ParticipantInput,
  PersonInput,
  PlaceInput,
} from "../../store/commands";
import type { DomainTable } from "../../store/tables";
import type { InsertValues, Tx } from "../../store/tx";
import type { IdFactory } from "./ids";

/*
 * Collects the rows of a demo tree in memory. The methods mirror the write
 * commands in `store/commands.ts` (same inputs, same derived columns) but
 * take their ids from a deterministic factory and end up in a handful of
 * bulk inserts instead of one statement per row.
 */

type Row<T extends DomainTable> = InsertValues<T> & { id: string };

export type MediaRow = Omit<Row<typeof mediaItems>, "id"> & { id?: string };

type Phonetics = ReturnType<typeof phoneticColumns>;

/** `EventInput` plus the columns the write command has no parameter for. */
export type DemoEventInput = EventInput & {
  isNegated?: boolean;
  agency?: string | null;
};

export class DemoBuilder {
  readonly persons: Row<typeof persons>[] = [];
  readonly names: Row<typeof personNames>[] = [];
  readonly families: Row<typeof families>[] = [];
  readonly partners: Row<typeof familyPartners>[] = [];
  readonly children: Row<typeof familyChildren>[] = [];
  readonly places: Row<typeof places>[] = [];
  readonly placeNames: Row<typeof placeNames>[] = [];
  readonly events: Row<typeof events>[] = [];
  readonly participants: Row<typeof eventParticipants>[] = [];
  readonly associations: Row<typeof personAssociations>[] = [];
  readonly repositories: Row<typeof repositories>[] = [];
  readonly sources: Row<typeof sources>[] = [];
  readonly citations: Row<typeof citations>[] = [];
  readonly citationLinks: Row<typeof citationLinks>[] = [];
  readonly notes: Row<typeof researchNotes>[] = [];
  readonly media: Row<typeof mediaItems>[] = [];
  readonly mediaLinks: Row<typeof mediaLinks>[] = [];

  private nextId: IdFactory;
  private readonly personById = new Map<string, Row<typeof persons>>();
  private readonly phonetics = new Map<string, Phonetics>();

  constructor(ids: IdFactory) {
    this.nextId = ids;
  }

  /** Switches to another id stream (showcase ids stay stable that way). */
  useIds(ids: IdFactory): void {
    this.nextId = ids;
  }

  newId(): string {
    return this.nextId();
  }

  addName(personId: string, input: NameInput): string {
    const { date, ...fields } = input;
    const id = fields.id ?? this.nextId();
    this.names.push({
      ...fields,
      ...this.phoneticsOf(fields),
      dateValue: dateToColumns(date ?? null).dateValue,
      id,
      personId,
    });
    return id;
  }

  addPerson(input: PersonInput = {}): string {
    const { name, names, ...fields } = input;
    const id = fields.id ?? this.nextId();
    const row = { ...fields, id };
    this.persons.push(row);
    this.personById.set(id, row);
    const all = [...(name ? [name] : []), ...(names ?? [])];
    for (const [index, entry] of all.entries()) {
      this.addName(id, { isPrimary: index === 0, sortOrder: index, ...entry });
    }
    return id;
  }

  setPrimaryMedia(personId: string, mediaId: string): void {
    const row = this.personById.get(personId);
    if (row) {
      row.primaryMediaId = mediaId;
    }
  }

  addParticipant(
    eventId: string,
    input: ParticipantInput,
    sortOrder = 0
  ): string {
    const id = this.nextId();
    this.participants.push({
      age: input.age,
      eventId,
      id,
      note: input.note,
      personId: input.personId,
      personPhrase: input.personPhrase,
      role: input.role ?? "principal",
      roleDetail: input.roleDetail,
      sortOrder,
    });
    return id;
  }

  addEvent(input: DemoEventInput): string {
    const { date, principalId, participants, ...fields } = input;
    const id = fields.id ?? this.nextId();
    this.events.push({ ...fields, ...dateToColumns(date ?? null), id });
    const all: ParticipantInput[] = [
      ...(principalId ? [{ personId: principalId }] : []),
      ...(participants ?? []),
    ];
    for (const [index, participant] of all.entries()) {
      this.addParticipant(id, participant, index);
    }
    return id;
  }

  /** "`associateId` is the `role` of `personId`" (GEDCOM `INDI.ASSO`). */
  addAssociation(personId: string, input: AssociationInput): string {
    const id = this.nextId();
    this.associations.push({
      associateId: input.associateId,
      id,
      personId,
      role: input.role ?? "other",
      roleDetail: input.roleDetail ?? null,
      sortOrder: input.sortOrder ?? 0,
    });
    return id;
  }

  addFamily(input: FamilyInput = {}): string {
    const { partner1Id, partner2Id, ...fields } = input;
    const id = fields.id ?? this.nextId();
    this.families.push({ ...fields, id });
    if (partner1Id) {
      this.partners.push({
        familyId: id,
        id: this.nextId(),
        personId: partner1Id,
        slot: 1,
      });
    }
    if (partner2Id) {
      this.partners.push({
        familyId: id,
        id: this.nextId(),
        personId: partner2Id,
        slot: 2,
      });
    }
    return id;
  }

  addChild(
    familyId: string,
    childId: string,
    options: ChildOptions = {}
  ): string {
    const id = this.nextId();
    this.children.push({ childId, familyId, id, ...options });
    return id;
  }

  addPlace(input: PlaceInput): string {
    const id = input.id ?? this.nextId();
    this.places.push({ ...input, id });
    return id;
  }

  addPlaceName(
    placeId: string,
    input: {
      name: string;
      language?: string | null;
      date?: HistoricalDate | null;
    }
  ): string {
    const id = this.nextId();
    this.placeNames.push({
      id,
      language: input.language,
      name: input.name,
      placeId,
      ...dateToColumns(input.date ?? null),
    });
    return id;
  }

  addRepository(input: InsertValues<typeof repositories>): string {
    const id = input.id ?? this.nextId();
    this.repositories.push({ ...input, id });
    return id;
  }

  addSource(input: InsertValues<typeof sources>): string {
    const id = input.id ?? this.nextId();
    this.sources.push({ ...input, id });
    return id;
  }

  linkCitation(citationId: string, target: CitationTarget): string {
    const id = this.nextId();
    this.citationLinks.push({
      citationId,
      id,
      targetId: target.id,
      targetKind: target.kind,
    });
    return id;
  }

  addCitation(input: CitationInput): string {
    const { date, targets, ...fields } = input;
    const id = fields.id ?? this.nextId();
    this.citations.push({ ...fields, ...dateToColumns(date ?? null), id });
    for (const target of targets ?? []) {
      this.linkCitation(id, target);
    }
    return id;
  }

  addNote(target: CitationTarget, body: string): string {
    const id = this.nextId();
    this.notes.push({ body, id, targetId: target.id, targetKind: target.kind });
    return id;
  }

  addMedia(row: MediaRow): string {
    const id = row.id ?? this.nextId();
    this.media.push({ ...row, id });
    return id;
  }

  linkMedia(
    mediaId: string,
    target: CitationTarget,
    options: {
      cropRect?: CropRect | null;
      caption?: string | null;
      sortOrder?: number;
    } = {}
  ): string {
    const id = this.nextId();
    this.mediaLinks.push({
      ...options,
      id,
      mediaId,
      targetId: target.id,
      targetKind: target.kind,
    });
    return id;
  }

  /** Queues everything as bulk inserts, parents before their dependents. */
  flush(tx: Tx): void {
    tx.insertMany(persons, this.persons);
    tx.insertMany(personNames, this.names);
    tx.insertMany(families, this.families);
    tx.insertMany(familyPartners, this.partners);
    tx.insertMany(familyChildren, this.children);
    tx.insertMany(places, this.places);
    tx.insertMany(placeNames, this.placeNames);
    tx.insertMany(events, this.events);
    tx.insertMany(eventParticipants, this.participants);
    tx.insertMany(personAssociations, this.associations);
    tx.insertMany(repositories, this.repositories);
    tx.insertMany(sources, this.sources);
    tx.insertMany(citations, this.citations);
    tx.insertMany(citationLinks, this.citationLinks);
    tx.insertMany(researchNotes, this.notes);
    tx.insertMany(mediaItems, this.media);
    tx.insertMany(mediaLinks, this.mediaLinks);
  }

  private phoneticsOf(name: {
    callName?: string | null;
    given?: string | null;
    surname?: string | null;
  }): Phonetics {
    const key = `${name.callName ?? ""}|${name.given ?? ""}|${name.surname ?? ""}`;
    let keys = this.phonetics.get(key);
    if (!keys) {
      keys = phoneticColumns(name);
      this.phonetics.set(key, keys);
    }
    return keys;
  }
}
