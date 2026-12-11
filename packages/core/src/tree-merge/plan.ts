import type { ImportRows, Row } from "../gedcom/import/context.ts";
import type { GedcomReading } from "../gedcom/import/index.ts";
import {
  EXTRA_RECORDS_META_KEY,
  parseStoredNodes,
} from "../gedcom/shared/meta.ts";
import type { GedcomNode } from "../gedcom/syntax/index.ts";
import { uuidv7 } from "../ids";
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
} from "../schema";
import type { TargetKind } from "../schema";
import type { LifeEvent, Person, TreeSnapshot } from "../snapshot/types";
import {
  extensionsTakingIn,
  fileIdentitiesOf,
  identitiesOf,
} from "../store/merge";
import { META_KEYS } from "../store/store";
import type { PatchValues, Tx } from "../store/tx";
import type { IncomingTree } from "./incoming";
import type { PersonPair } from "./match";

/**
 * Merging a file into the open tree, as rows (D-106). Every row of the
 * file either is a row here already (the same person, family, place,
 * source, name, event, citation, …) or is added, pointing at rows here
 * where it points at one that is. Nothing the file says is dropped: a
 * value that differs is added next to the one here, and a row here is only
 * ever added to, never changed. What the file adds is cited with a source
 * for the file itself, on top of the citations it brings.
 */

/** The source that stands for the file. */
export interface FileSourceInput {
  title: string;
  /** Who sent it, which program wrote it, when it came. */
  text: string | null;
}

export interface MergeOptions {
  /** The pairs of persons that are one person (`pairPersons`, then the user). */
  pairs: readonly PersonPair[];
  /** A source for the file, cited by everything it adds. */
  fileSource: FileSourceInput | null;
}

/** What one paired person gets from the file. */
export interface AddedToPerson {
  names: string[];
  events: string[];
}

export interface MergePlan {
  /** Rows to add; what they point at is here already or added with them. */
  rows: ImportRows;
  media: Row<typeof mediaItems>[];
  mediaUpdates: ReadonlyMap<string, PatchValues<typeof mediaItems>>;
  personPatches: ReadonlyMap<string, PatchValues<typeof persons>>;
  meta: ReadonlyMap<string, string>;
  /** Row of the file → the row here that it is. */
  same: ReadonlyMap<string, string>;
  /** Per paired person here: the names and events the file adds. */
  addedTo: ReadonlyMap<string, AddedToPerson>;
}

const norm = (value: string | null | undefined): string =>
  (value ?? "").trim().toLocaleLowerCase("de").replaceAll(/\s+/gu, " ");

const SECOND_LINEAGE_LABEL = "Lineage";

interface UniqueIndex {
  add: (key: string, id: string) => void;
  find: (keys: readonly string[]) => string | null | undefined;
}

/** An index that remembers only keys naming one row. */
const uniqueIndex = (): UniqueIndex => {
  const ids = new Map<string, string | null>();
  return {
    add: (key, id) => {
      const known = ids.get(key);
      ids.set(key, known === undefined || known === id ? id : null);
    },
    find: (keys) =>
      keys.map((key) => ids.get(key)).find((id) => typeof id === "string"),
  };
};

const emptyRows = (): ImportRows => ({
  associations: [],
  children: [],
  citationLinks: [],
  citations: [],
  events: [],
  families: [],
  mediaLinks: [],
  names: [],
  notes: [],
  participants: [],
  partners: [],
  persons: [],
  placeNames: [],
  places: [],
  repositories: [],
  sources: [],
});

const nameKey = (name: {
  type?: string | null;
  prefix?: string | null;
  given?: string | null;
  callName?: string | null;
  nickname?: string | null;
  surnamePrefix?: string | null;
  surname?: string | null;
  suffix?: string | null;
}): string =>
  [
    name.type ?? "birth",
    name.prefix,
    name.given,
    name.callName,
    name.nickname,
    name.surnamePrefix,
    name.surname,
    name.suffix,
  ]
    .map(norm)
    .join("|");

const eventKey = (
  event: {
    type: string;
    customLabel?: string | null;
    dateValue?: string | null;
    value?: string | null;
    isNegated?: boolean | null;
  },
  placeId: string | null
): string =>
  [
    event.type,
    // The label names a custom event; on others a file may or may not
    // carry one (a person's marriage is written as `EVEN` with `TYPE`).
    event.type === "custom" ? norm(event.customLabel) : "",
    norm(event.dateValue),
    placeId ?? "",
    norm(event.value),
    event.isNegated ? "no" : "",
  ].join("|");

/** A detail of the file that is missing or the same as the one here. */
const fits = (value: string, here: string): boolean =>
  value === "" || value === here;

/**
 * Whether an event of the file says nothing that one here does not: same
 * kind, and each of its details either missing or the same. A birth with a
 * date and no place is then the birth here with that date and a place.
 */
const saysNoMore = (
  theirs: Parameters<typeof eventKey>[0],
  placeId: string | null,
  ours: Parameters<typeof eventKey>[0] & { placeId?: string | null }
): boolean =>
  theirs.type === ours.type &&
  Boolean(theirs.isNegated) === Boolean(ours.isNegated) &&
  (theirs.type !== "custom" ||
    fits(norm(theirs.customLabel), norm(ours.customLabel))) &&
  fits(norm(theirs.dateValue), norm(ours.dateValue)) &&
  fits(placeId ?? "", ours.placeId ?? "") &&
  fits(norm(theirs.value), norm(ours.value));

/** Places of the file, each after the place it lies in. */
const placesInOrder = (
  rows: readonly Row<typeof places>[]
): Row<typeof places>[] => {
  const byId = new Map(rows.map((row) => [row.id, row]));
  const done = new Set<string>();
  const ordered: Row<typeof places>[] = [];
  const visit = (row: Row<typeof places>, path: Set<string>): void => {
    if (done.has(row.id) || path.has(row.id)) {
      return;
    }
    path.add(row.id);
    const parent = row.parentId ? byId.get(row.parentId) : undefined;
    if (parent) {
      visit(parent, path);
    }
    done.add(row.id);
    ordered.push(row);
  };
  for (const row of rows) {
    visit(row, new Set());
  }
  return ordered;
};

class Planner {
  readonly rows = emptyRows();
  readonly media: Row<typeof mediaItems>[] = [];
  readonly same = new Map<string, string>();
  readonly personPatches = new Map<string, PatchValues<typeof persons>>();
  readonly meta = new Map<string, string>();
  readonly addedTo = new Map<string, AddedToPerson>();
  /** Events here that an event of the file was found to be. */
  readonly matchedEvents = new Set<string>();
  /** Rows the file adds that its source is to be cited on. */
  readonly cited: { kind: TargetKind; id: string }[] = [];

  readonly here: TreeSnapshot;
  readonly incoming: IncomingTree;

  constructor(here: TreeSnapshot, incoming: IncomingTree) {
    this.here = here;
    this.incoming = incoming;
  }

  get reading(): GedcomReading {
    return this.incoming.reading;
  }

  /** Where a row of the file ends up: the row here it is, else itself. */
  to(id: string): string;
  to(id: string | null | undefined): string | null;
  to(id: string | null | undefined): string | null {
    return id ? (this.same.get(id) ?? id) : null;
  }

  isPaired(personId: string): boolean {
    return this.same.has(personId);
  }

  added(personHereId: string): AddedToPerson {
    let entry = this.addedTo.get(personHereId);
    if (!entry) {
      entry = { events: [], names: [] };
      this.addedTo.set(personHereId, entry);
    }
    return entry;
  }

  persons(pairs: readonly PersonPair[]): void {
    for (const pair of pairs) {
      this.same.set(pair.incomingId, pair.hereId);
    }
    for (const row of this.reading.rows.persons) {
      const hereId = this.same.get(row.id);
      const ours = hereId ? this.here.persons.get(hereId) : undefined;
      if (!ours) {
        this.rows.persons.push(row);
        this.cited.push({ id: row.id, kind: "person" });
        continue;
      }
      if (ours.lineage && row.lineage && ours.lineage !== row.lineage) {
        this.addEvent(
          {
            customLabel: SECOND_LINEAGE_LABEL,
            id: uuidv7(),
            type: "custom",
            value: row.lineage,
          },
          ours.id
        );
      }
      this.patchPerson(ours, {
        extensions: extensionsTakingIn(
          ours,
          fileIdentitiesOf(row),
          row.extensions ?? null
        ),
        isLiving: ours.isLiving ?? row.isLiving ?? null,
        isPrivate: ours.isPrivate || (row.isPrivate ?? false),
        lineage: ours.lineage ?? row.lineage ?? null,
        sex: ours.sex === "U" ? (row.sex ?? "U") : ours.sex,
      });
    }
  }

  /** Keeps only what changes: a person nothing is added to is not written. */
  patchPerson(ours: Person, patch: PatchValues<typeof persons>): void {
    const current: Record<string, unknown> = ours;
    const changed = Object.fromEntries(
      Object.entries(patch).filter(
        ([key, value]) =>
          JSON.stringify(value ?? null) !== JSON.stringify(current[key] ?? null)
      )
    );
    if (Object.keys(changed).length > 0) {
      this.personPatches.set(ours.id, changed);
    }
  }

  /** Repositories and sources: by identity, else by their words. */
  sourcesAndRepositories(): void {
    const repositoryIndex = uniqueIndex();
    for (const row of this.here.repositories.values()) {
      for (const identity of identitiesOf(row)) {
        repositoryIndex.add(`uid|${identity}`, row.id);
      }
      repositoryIndex.add(`name|${norm(row.name)}`, row.id);
    }
    for (const row of this.reading.rows.repositories) {
      const hereId = repositoryIndex.find([
        ...fileIdentitiesOf(row).map((identity) => `uid|${identity}`),
        `name|${norm(row.name)}`,
      ]);
      if (hereId) {
        this.same.set(row.id, hereId);
      } else {
        this.rows.repositories.push(row);
      }
    }
    const sourceIndex = uniqueIndex();
    for (const row of this.here.sources.values()) {
      for (const identity of identitiesOf(row)) {
        sourceIndex.add(`uid|${identity}`, row.id);
      }
      sourceIndex.add(`title|${norm(row.title)}|${norm(row.author)}`, row.id);
    }
    for (const row of this.reading.rows.sources) {
      const hereId = sourceIndex.find([
        ...fileIdentitiesOf(row).map((identity) => `uid|${identity}`),
        `title|${norm(row.title)}|${norm(row.author)}`,
      ]);
      if (hereId) {
        this.same.set(row.id, hereId);
      } else {
        this.rows.sources.push({
          ...row,
          repositoryId: this.to(row.repositoryId),
        });
      }
    }
  }

  /** Places: by identity or GOV id, else by name within the same place. */
  places(): void {
    const index = uniqueIndex();
    for (const row of this.here.places.values()) {
      for (const identity of identitiesOf(row)) {
        index.add(`uid|${identity}`, row.id);
      }
      if (row.govId) {
        index.add(`gov|${row.govId}`, row.id);
      }
      index.add(`in|${row.parentId ?? ""}|${norm(row.name)}`, row.id);
    }
    for (const row of placesInOrder(this.reading.rows.places)) {
      const parentId = this.to(row.parentId);
      const hereId = index.find([
        ...fileIdentitiesOf(row).map((identity) => `uid|${identity}`),
        ...(row.govId ? [`gov|${row.govId}`] : []),
        `in|${parentId ?? ""}|${norm(row.name)}`,
      ]);
      if (hereId) {
        this.same.set(row.id, hereId);
      } else {
        this.rows.places.push({ ...row, parentId });
      }
    }
    const named = new Set(
      [...this.here.placeNamesByPlace.values()]
        .flat()
        .map(
          (name) => `${name.placeId}|${norm(name.name)}|${name.language ?? ""}`
        )
    );
    for (const row of this.reading.rows.placeNames) {
      const placeId = this.to(row.placeId);
      const key = `${placeId}|${norm(row.name)}|${row.language ?? ""}`;
      if (!named.has(key)) {
        named.add(key);
        this.rows.placeNames.push({ ...row, placeId });
      }
    }
  }

  /** Items whose file did not come along: by identity; stored ones are here. */
  mediaItems(): void {
    const index = uniqueIndex();
    for (const row of this.here.media.values()) {
      for (const identity of identitiesOf(row)) {
        index.add(`uid|${identity}`, row.id);
      }
    }
    for (const row of this.reading.media) {
      const hereId = index.find(
        fileIdentitiesOf(row).map((identity) => `uid|${identity}`)
      );
      if (hereId) {
        this.same.set(row.id, hereId);
      } else {
        this.media.push(row);
      }
    }
    for (const row of this.reading.rows.persons) {
      const hereId = this.same.get(row.id);
      const ours = hereId ? this.here.persons.get(hereId) : undefined;
      if (ours && !ours.primaryMediaId && row.primaryMediaId) {
        this.patchPerson(ours, {
          ...this.personPatches.get(ours.id),
          primaryMediaId: this.to(row.primaryMediaId),
        });
      } else if (!hereId && row.primaryMediaId) {
        row.primaryMediaId = this.to(row.primaryMediaId);
      }
    }
  }

  /** A family here with just these partners, when there is one. */
  familyWith(partnerIds: readonly string[]): string | undefined {
    const [first] = partnerIds;
    if (!first) {
      return undefined;
    }
    const wanted = [...partnerIds].toSorted().join("|");
    const found = (this.here.familiesByPartner.get(first) ?? []).filter(
      (familyId) =>
        (this.here.partnersByFamily.get(familyId) ?? [])
          .map((partner) => partner.personId)
          .toSorted()
          .join("|") === wanted
    );
    return found.length === 1 ? found[0] : undefined;
  }

  families(): void {
    const partnersOf = new Map<string, string[]>();
    for (const row of this.reading.rows.partners) {
      const list = partnersOf.get(row.familyId) ?? [];
      list.push(row.personId);
      partnersOf.set(row.familyId, list);
    }
    for (const row of this.reading.rows.families) {
      const partnerIds = partnersOf.get(row.id) ?? [];
      const allPaired =
        partnerIds.length > 0 && partnerIds.every((id) => this.isPaired(id));
      const hereId = allPaired
        ? this.familyWith(partnerIds.map((id) => this.to(id)))
        : undefined;
      if (hereId) {
        this.same.set(row.id, hereId);
      } else {
        this.rows.families.push(row);
        this.cited.push({ id: row.id, kind: "family" });
      }
    }
    for (const row of this.reading.rows.partners) {
      if (!this.same.has(row.familyId)) {
        this.rows.partners.push({ ...row, personId: this.to(row.personId) });
      }
    }
    const linked = new Map<string, string>();
    const nextOrder = new Map<string, number>();
    for (const [familyId, links] of this.here.childrenByFamily) {
      for (const link of links) {
        linked.set(`${familyId}|${link.childId}`, link.id);
      }
      nextOrder.set(
        familyId,
        Math.max(-1, ...links.map((link) => link.sortOrder)) + 1
      );
    }
    for (const row of this.reading.rows.children) {
      const familyId = this.to(row.familyId);
      const childId = this.to(row.childId);
      const key = `${familyId}|${childId}`;
      const hereId = linked.get(key);
      if (hereId) {
        this.same.set(row.id, hereId);
        continue;
      }
      linked.set(key, row.id);
      const sortOrder = nextOrder.get(familyId);
      if (sortOrder !== undefined) {
        nextOrder.set(familyId, sortOrder + 1);
      }
      this.rows.children.push({
        ...row,
        childId,
        familyId,
        sortOrder: sortOrder ?? row.sortOrder,
      });
      this.cited.push({ id: row.id, kind: "family_child" });
    }
  }

  names(): void {
    const keys = new Map<string, string>();
    const nextOrder = new Map<string, number>();
    for (const [personId, names] of this.here.namesByPerson) {
      for (const name of names) {
        keys.set(`${personId}|${nameKey(name)}`, name.id);
      }
      nextOrder.set(
        personId,
        Math.max(-1, ...names.map((name) => name.sortOrder)) + 1
      );
    }
    for (const row of this.reading.rows.names) {
      if (!this.isPaired(row.personId)) {
        this.rows.names.push(row);
        continue;
      }
      const personId = this.to(row.personId);
      const key = `${personId}|${nameKey(row)}`;
      const hereId = keys.get(key);
      if (hereId) {
        this.same.set(row.id, hereId);
        continue;
      }
      keys.set(key, row.id);
      const sortOrder = nextOrder.get(personId) ?? 0;
      nextOrder.set(personId, sortOrder + 1);
      this.rows.names.push({ ...row, isPrimary: false, personId, sortOrder });
      this.cited.push({ id: row.id, kind: "name" });
      this.added(personId).names.push(row.id);
    }
  }

  /** The events here that an event of the file could be. */
  eventsHereFor(event: Row<typeof events>): readonly LifeEvent[] | null {
    if (event.familyId) {
      const familyId = this.same.get(event.familyId);
      return familyId ? (this.here.eventsByFamily.get(familyId) ?? []) : null;
    }
    const principals = (
      this.incoming.snapshot.participantsByEvent.get(event.id) ?? []
    ).filter((participant) => participant.role === "principal");
    const [only] = principals;
    const personId =
      principals.length === 1 && only?.personId
        ? this.same.get(only.personId)
        : undefined;
    if (!personId) {
      return null;
    }
    return (this.here.participationsByPerson.get(personId) ?? []).flatMap(
      (participation) => {
        const ours = this.here.events.get(participation.eventId);
        return participation.role === "principal" && ours ? [ours] : [];
      }
    );
  }

  /** The paired person an event of the file belongs to, if any. */
  ownerHere(event: Row<typeof events>): string | undefined {
    const principal = (
      this.incoming.snapshot.participantsByEvent.get(event.id) ?? []
    ).find((participant) => participant.role === "principal");
    return principal?.personId ? this.same.get(principal.personId) : undefined;
  }

  addEvent(row: Row<typeof events>, principalId: string | null): void {
    this.rows.events.push(row);
    this.cited.push({ id: row.id, kind: "event" });
    if (principalId) {
      this.rows.participants.push({
        eventId: row.id,
        id: uuidv7(),
        personId: principalId,
        role: "principal",
      });
      this.added(principalId).events.push(row.id);
    }
  }

  events(): void {
    for (const row of this.reading.rows.events) {
      const placeId = this.to(row.placeId);
      const candidates = this.eventsHereFor(row);
      const key = eventKey(row, placeId);
      const open = candidates?.filter(
        (ours) => !this.matchedEvents.has(ours.id)
      );
      const hereEvent =
        open?.find((ours) => eventKey(ours, ours.placeId) === key) ??
        open?.find((ours) => saysNoMore(row, placeId, ours));
      if (hereEvent) {
        this.same.set(row.id, hereEvent.id);
        this.matchedEvents.add(hereEvent.id);
        continue;
      }
      const sameType = candidates?.some((ours) => ours.type === row.type);
      this.rows.events.push({
        ...row,
        familyId: this.to(row.familyId),
        isPrimary: sameType ? false : row.isPrimary,
        placeId,
      });
      this.cited.push({ id: row.id, kind: "event" });
      const owner = this.ownerHere(row);
      if (owner) {
        this.added(owner).events.push(row.id);
      }
    }
    const taken = new Set(
      [...this.here.participantsByEvent.values()]
        .flat()
        .map((row) => `${row.eventId}|${row.personId ?? ""}|${row.role}`)
    );
    for (const row of this.reading.rows.participants) {
      const eventId = this.to(row.eventId);
      const personId = this.to(row.personId);
      const key = `${eventId}|${personId ?? ""}|${row.role ?? "principal"}`;
      if (!taken.has(key)) {
        taken.add(key);
        this.rows.participants.push({ ...row, eventId, personId });
      }
    }
    const tied = new Set(
      [...this.here.associationsByPerson.values()]
        .flat()
        .map((row) => `${row.personId}|${row.associateId}|${row.role}`)
    );
    for (const row of this.reading.rows.associations) {
      const personId = this.to(row.personId);
      const associateId = this.to(row.associateId);
      const key = `${personId}|${associateId}|${row.role ?? "other"}`;
      if (!tied.has(key) && personId !== associateId) {
        tied.add(key);
        this.rows.associations.push({ ...row, associateId, personId });
      }
    }
  }

  citationsAndLinks(): void {
    const citationIndex = uniqueIndex();
    for (const row of this.here.citations.values()) {
      citationIndex.add(
        `${row.sourceId}|${norm(row.page)}|${norm(row.dateValue)}`,
        row.id
      );
    }
    for (const row of this.reading.rows.citations) {
      const sourceId = this.to(row.sourceId);
      const hereId = this.same.has(row.sourceId)
        ? citationIndex.find([
            `${sourceId}|${norm(row.page)}|${norm(row.dateValue)}`,
          ])
        : undefined;
      if (hereId) {
        this.same.set(row.id, hereId);
      } else {
        this.rows.citations.push({ ...row, sourceId });
      }
    }
    const cited = new Set(
      [...this.here.citationLinksByCitation.values()]
        .flat()
        .map((row) => `${row.citationId}|${row.targetKind}|${row.targetId}`)
    );
    for (const row of this.reading.rows.citationLinks) {
      const citationId = this.to(row.citationId);
      const targetId = this.to(row.targetId);
      const key = `${citationId}|${row.targetKind}|${targetId}`;
      if (!cited.has(key)) {
        cited.add(key);
        this.rows.citationLinks.push({ ...row, citationId, targetId });
      }
    }
    const noted = new Set(
      [...this.here.notes.values()].map(
        (row) => `${row.targetKind}|${row.targetId}|${norm(row.body)}`
      )
    );
    for (const row of this.reading.rows.notes) {
      const targetId = this.to(row.targetId);
      const key = `${row.targetKind}|${targetId}|${norm(row.body)}`;
      if (!noted.has(key)) {
        noted.add(key);
        this.rows.notes.push({ ...row, targetId });
      }
    }
    const shown = new Set(
      [...this.here.mediaLinksByMedia.values()]
        .flat()
        .map((row) => `${row.mediaId}|${row.targetKind}|${row.targetId}`)
    );
    for (const row of this.reading.rows.mediaLinks) {
      const mediaId = this.to(row.mediaId);
      const targetId = this.to(row.targetId);
      const key = `${mediaId}|${row.targetKind}|${targetId}`;
      if (!shown.has(key)) {
        shown.add(key);
        this.rows.mediaLinks.push({ ...row, mediaId, targetId });
      }
    }
  }

  fileSource(input: FileSourceInput | null): void {
    if (!input || this.cited.length === 0) {
      return;
    }
    const sourceId = uuidv7();
    const citationId = uuidv7();
    this.rows.sources.push({
      id: sourceId,
      text: input.text,
      title: input.title,
      type: "other",
    });
    this.rows.citations.push({ id: citationId, sourceId });
    for (const target of this.cited) {
      this.rows.citationLinks.push({
        citationId,
        id: uuidv7(),
        targetId: target.id,
        targetKind: target.kind,
      });
    }
  }

  metaRows(): void {
    const { extraRecords, homePersonId } = this.reading;
    if (extraRecords.length > 0) {
      const kept: GedcomNode[] = parseStoredNodes(
        this.here.meta.get(EXTRA_RECORDS_META_KEY)
      );
      this.meta.set(
        EXTRA_RECORDS_META_KEY,
        JSON.stringify([...kept, ...extraRecords])
      );
    }
    if (homePersonId && !this.here.meta.get(META_KEYS.homePersonId)) {
      this.meta.set(META_KEYS.homePersonId, this.to(homePersonId));
    }
  }
}

/** Works out what merging the file into the open tree adds and pairs. */
export const planMerge = (
  here: TreeSnapshot,
  incoming: IncomingTree,
  options: MergeOptions
): MergePlan => {
  const planner = new Planner(here, incoming);
  planner.persons(options.pairs);
  planner.sourcesAndRepositories();
  planner.places();
  planner.mediaItems();
  planner.families();
  planner.names();
  planner.events();
  planner.citationsAndLinks();
  planner.fileSource(options.fileSource);
  planner.metaRows();
  const fresh = new Set(planner.media.map((row) => row.id));
  return {
    addedTo: planner.addedTo,
    media: planner.media,
    // A stored file that was here already keeps what it says here.
    mediaUpdates: new Map(
      [...incoming.reading.mediaUpdates].filter(
        ([id]) => !(here.media.has(id) || fresh.has(id))
      )
    ),
    meta: planner.meta,
    personPatches: planner.personPatches,
    rows: planner.rows,
    same: planner.same,
  };
};

/** Writes a plan: one write, so one step to undo. */
export const writeMerge = (tx: Tx, plan: MergePlan): void => {
  const { rows } = plan;
  tx.insertMany(mediaItems, plan.media);
  for (const [id, patch] of plan.mediaUpdates) {
    tx.update(mediaItems, id, patch);
  }
  tx.insertMany(persons, rows.persons);
  for (const [id, patch] of plan.personPatches) {
    tx.update(persons, id, patch);
    tx.reindexLater("person", id);
  }
  tx.insertMany(personNames, rows.names);
  tx.insertMany(families, rows.families);
  tx.insertMany(familyPartners, rows.partners);
  tx.insertMany(familyChildren, rows.children);
  tx.insertMany(places, rows.places);
  tx.insertMany(placeNames, rows.placeNames);
  tx.insertMany(events, rows.events);
  tx.insertMany(eventParticipants, rows.participants);
  tx.insertMany(personAssociations, rows.associations);
  tx.insertMany(repositories, rows.repositories);
  tx.insertMany(sources, rows.sources);
  tx.insertMany(citations, rows.citations);
  tx.insertMany(citationLinks, rows.citationLinks);
  tx.insertMany(researchNotes, rows.notes);
  tx.insertMany(mediaLinks, rows.mediaLinks);
  for (const [key, value] of plan.meta) {
    tx.setMeta(key, value);
  }
};
