import { DEATH_TYPES } from "../gedcom/shared/events.ts";
import { partnerTags } from "../gedcom/shared/partners.ts";
import { findChild, findChildren, node } from "../gedcom/syntax/index.ts";
import type { GedcomNode } from "../gedcom/syntax/index.ts";
import { identityOf, uuidv7 } from "../ids";
import type { Identified } from "../ids";
import type { GedcomExtensionNode, TargetKind } from "../schema";
import { relationIn } from "../snapshot/selectors";
import { targetKey } from "../snapshot/types";
import type { TreeSnapshot } from "../snapshot/types";
import { isNameWithheld } from "../snapshot/withheld";
import { parseStoredList } from "../store/meta-keys";
import {
  CITATION_DETAILS,
  EVENT_DETAILS,
  MEDIA_LINK_DETAILS,
  NAME_DETAILS,
  PARTICIPANT_DETAILS,
  saidIn,
} from "./fill";
import { eventKey, nameKey, norm } from "./keys";

/**
 * The shared base of two copies of a tree (D-115). A file Urahn writes in
 * full carries a stand id in its header; the project keeps a fingerprint
 * of every person and family as they were in that file, and so does a
 * project made from it. When a file that grew from a known stand is merged
 * back, each record compares three ways: what changed on one side only is
 * taken over, deletions included; what changed on both sides is merged as
 * without a base (D-106), keeping both values.
 */

/** Header structure with the stand of a file and the stands it grew from. */
export const STAND_TAG = "_STAND";
export const STAND_FROM_TAG = "_FROM";

/** Where the project keeps the fingerprints of its last stands. */
export const MERGE_BASES_META_KEY = "merge_bases";

/** How many stands a project keeps: each is about 50 bytes a record. */
const KEPT_BASES = 3;

/** One stand: when it was written, and a fingerprint per record. */
export interface MergeBase {
  stand: string;
  at: number;
  /** `person:<identity>` / `family:<identity>` → fingerprint. */
  records: Record<string, string>;
}

/** The stand a file names and the stands it says it grew from. */
export interface FileStand {
  stand: string;
  from: string[];
}

/** A short, stable hash of a text (cyrb53). */
const hashOf = (text: string): string => {
  let first = 0xde_ad_be_ef;
  let second = 0x41_c6_ce_57;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.codePointAt(index) ?? 0;
    first = Math.imul(first ^ code, 2_654_435_761);
    second = Math.imul(second ^ code, 1_597_334_677);
  }
  first =
    Math.imul(first ^ (first >>> 16), 2_246_822_507) ^
    Math.imul(second ^ (second >>> 13), 3_266_489_909);
  second =
    Math.imul(second ^ (second >>> 16), 2_246_822_507) ^
    Math.imul(first ^ (first >>> 13), 3_266_489_909);
  return (
    (second >>> 0).toString(36).padStart(7, "0") +
    (first >>> 0).toString(36).padStart(7, "0")
  );
};

/** What a record's own GEDCOM structures say, without its identities. */
const extensionsKey = (
  extensions: readonly GedcomExtensionNode[] | null
): string => {
  const plain = (part: GedcomExtensionNode): unknown => ({
    c: (part.children ?? []).map(plain),
    p: part.pointer ?? "",
    t: part.tag,
    v: part.value ?? "",
  });
  return JSON.stringify(
    (extensions ?? []).filter((part) => part.tag !== "UID").map(plain)
  );
};

/** What a row says beyond the words it is told by, and only what it says. */
const further = <T extends object>(
  row: T,
  columns: readonly (keyof T)[]
): string[] =>
  columns.flatMap((column) => {
    const said = saidIn(row[column]);
    return said ? [`${String(column)}=${said}`] : [];
  });

/**
 * Reads a record the same way in any copy: rows it owns by what they say,
 * records it points at by their identity, so an unchanged record has the
 * same fingerprint here and in a project made from the file.
 */
class Reader {
  readonly snapshot: TreeSnapshot;
  readonly records: Readonly<
    Record<
      "person" | "family" | "place" | "source",
      ReadonlyMap<string, Identified>
    >
  >;

  constructor(snapshot: TreeSnapshot) {
    this.snapshot = snapshot;
    this.records = {
      family: snapshot.families,
      person: snapshot.persons,
      place: snapshot.places,
      source: snapshot.sources,
    };
  }

  identity(kind: "person" | "family" | "place" | "source", id: string | null) {
    if (!id) {
      return "";
    }
    const row = this.records[kind].get(id);
    return row ? identityOf(row) : "";
  }

  /** Citations, notes and pictures on a row, in words. */
  attached(kind: TargetKind, id: string): string[] {
    const key = targetKey(kind, id);
    const citations = (this.snapshot.citationLinksByTarget.get(key) ?? []).map(
      (link) => {
        const citation = this.snapshot.citations.get(link.citationId);
        return citation
          ? [
              `c|${this.identity("source", citation.sourceId)}|${norm(citation.page)}|${norm(citation.dateValue)}`,
              ...further(citation, CITATION_DETAILS),
              ...further(link, ["informant"]),
            ].join("|")
          : "c|";
      }
    );
    const notes = (this.snapshot.notesByTarget.get(key) ?? []).map(
      (note) => `n|${norm(note.body)}`
    );
    const media = (this.snapshot.mediaLinksByTarget.get(key) ?? []).map(
      (link) => {
        const item = this.snapshot.media.get(link.mediaId);
        return [
          `m|${item ? identityOf(item) : ""}`,
          ...further(link, MEDIA_LINK_DETAILS),
        ].join("|");
      }
    );
    return [...citations, ...notes, ...media].toSorted();
  }

  event(eventId: string): string {
    const event = this.snapshot.events.get(eventId);
    if (!event) {
      return "";
    }
    const others = (this.snapshot.participantsByEvent.get(eventId) ?? [])
      .filter((participant) => participant.role !== "principal")
      .map((participant) =>
        [
          participant.role,
          this.identity("person", participant.personId),
          ...further(participant, PARTICIPANT_DETAILS),
        ].join("|")
      )
      .toSorted();
    return [
      eventKey(event, this.identity("place", event.placeId)),
      ...further(event, EVENT_DETAILS),
      ...others,
      ...this.attached("event", eventId),
    ].join("~");
  }

  person(personId: string): string {
    const person = this.snapshot.persons.get(personId);
    if (!person) {
      return "";
    }
    // As the file has them: without the names it leaves out (D-112).
    const names = (this.snapshot.namesByPerson.get(personId) ?? [])
      .filter((name) => !isNameWithheld(this.snapshot, name))
      .map((name) =>
        [
          nameKey(name),
          ...further(name, NAME_DETAILS),
          ...this.attached("name", name.id),
        ].join("~")
      )
      .toSorted();
    const events = (this.snapshot.participationsByPerson.get(personId) ?? [])
      .filter((participation) => participation.role === "principal")
      .flatMap((participation) => {
        const event = this.snapshot.events.get(participation.eventId);
        return event && !event.familyId ? [this.event(event.id)] : [];
      })
      .toSorted();
    const ties = (this.snapshot.associationsByPerson.get(personId) ?? [])
      .map(
        (tie) =>
          `${tie.role}|${norm(tie.roleDetail)}|${this.identity("person", tie.associateId)}`
      )
      .toSorted();
    const portrait = person.primaryMediaId
      ? this.snapshot.media.get(person.primaryMediaId)
      : undefined;
    const hasDied = (
      this.snapshot.participationsByPerson.get(personId) ?? []
    ).some(({ eventId, role }) => {
      const event = this.snapshot.events.get(eventId);
      return (
        role === "principal" &&
        event &&
        !event.isNegated &&
        DEATH_TYPES.has(event.type)
      );
    });
    // A file says it only where a recorded death does not.
    const saysLiving = person.isLiving === true || !hasDied;
    return JSON.stringify([
      person.sex,
      ...(saysLiving ? further(person, ["isLiving"]) : []),
      person.isPrivate,
      norm(person.lineage),
      portrait ? identityOf(portrait) : "",
      extensionsKey(person.extensions),
      names,
      events,
      ties,
      this.attached("person", personId),
    ]);
  }

  family(familyId: string): string {
    const family = this.snapshot.families.get(familyId);
    if (!family) {
      return "";
    }
    const partners = (this.snapshot.partnersByFamily.get(familyId) ?? [])
      .map((partner) => this.identity("person", partner.personId))
      .toSorted();
    // In the order a file has the partners in, whichever place they have here.
    const [firstTag] = partnerTags(this.snapshot, familyId);
    const slots = firstTag === "HUSB" ? [1, 2] : [2, 1];
    const children = (this.snapshot.childrenByFamily.get(familyId) ?? [])
      .map((link) =>
        [
          this.identity("person", link.childId),
          ...slots.map((slot) => relationIn(link, slot)),
          ...this.attached("family_child", link.id),
        ].join("|")
      )
      .toSorted();
    const events = (this.snapshot.eventsByFamily.get(familyId) ?? [])
      .map((event) => this.event(event.id))
      .toSorted();
    return JSON.stringify([
      family.type,
      extensionsKey(family.extensions),
      partners,
      children,
      events,
      this.attached("family", familyId),
    ]);
  }
}

/** The kinds of record a base keeps a fingerprint of. */
export type BaseRecordKind = "person" | "family";

/** The key of a record in a base: its kind and its identity. */
export const recordKey = (kind: BaseRecordKind, row: Identified): string =>
  `${kind}:${identityOf(row)}`;

/** The fingerprint of every person and family of a tree, by `recordKey`. */
export const fingerprintsOf = (
  snapshot: TreeSnapshot
): Record<string, string> => {
  const reader = new Reader(snapshot);
  const records: Record<string, string> = {};
  for (const person of snapshot.persons.values()) {
    records[recordKey("person", person)] = hashOf(reader.person(person.id));
  }
  for (const family of snapshot.families.values()) {
    records[recordKey("family", family)] = hashOf(reader.family(family.id));
  }
  return records;
};

const isBase = (value: unknown): value is MergeBase =>
  typeof value === "object" &&
  value !== null &&
  "stand" in value &&
  typeof value.stand === "string" &&
  "at" in value &&
  typeof value.at === "number" &&
  "records" in value &&
  typeof value.records === "object";

/** Stands as stored. */
export const parseBases = (stored: string | undefined): MergeBase[] =>
  parseStoredList(stored, isBase);

/** The base a file grew from that this project knows, if any. */
export const baseFor = (
  bases: readonly MergeBase[],
  stand: FileStand | null
): MergeBase | null => {
  if (!stand) {
    return null;
  }
  for (const id of [stand.stand, ...stand.from]) {
    const found = bases.find((base) => base.stand === id);
    if (found) {
      return found;
    }
  }
  return null;
};

/** The stand a file's header names, if Urahn wrote it. */
export const fileStandOf = (header: GedcomNode | null): FileStand | null => {
  const stand = header ? findChild(header, STAND_TAG) : undefined;
  if (!stand?.value) {
    return null;
  }
  return {
    from: findChildren(stand, STAND_FROM_TAG).flatMap((part) =>
      part.value ? [part.value] : []
    ),
    stand: stand.value,
  };
};

/** The header structure for a stand. */
export const standNode = (stand: FileStand): GedcomNode =>
  node(
    STAND_TAG,
    stand.stand,
    stand.from.map((id) => node(STAND_FROM_TAG, id))
  );

/**
 * A new stand for a file written in full, naming the stands the project
 * keeps: the file names it in its header.
 */
export const newStand = (kept: readonly MergeBase[]): FileStand => ({
  from: kept.map((base) => base.stand),
  stand: uuidv7(),
});

/** The stands kept with one more in front, as stored text. */
export const withBase = (kept: readonly MergeBase[], base: MergeBase): string =>
  JSON.stringify(
    [base, ...kept.filter((known) => known.stand !== base.stand)].slice(
      0,
      KEPT_BASES
    )
  );
