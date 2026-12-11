import {
  citationLinks,
  citations,
  eventParticipants,
  events,
  families,
  familyChildren,
  mediaItems,
  mediaLinks,
  personAssociations,
  personNames,
  persons,
  places,
  repositories,
  researchNotes,
  sources,
} from "../schema";
import type { GedcomExtensionNode } from "../schema";
import type { TreeSnapshot } from "../snapshot/types.ts";
import type { DomainTable } from "../store/tables.ts";
import type { Tx } from "../store/tx.ts";
import { sharedNoteXref } from "./export/details.ts";
import { countKept, holdsKept, withoutKept } from "./shared/kept-nodes.ts";
import {
  EXTRA_RECORDS_META_KEY,
  isOwnSubmitter,
  parseStoredNodes,
} from "./shared/meta.ts";

/**
 * What GEDCOM files held that Urahn keeps without showing it: another
 * program's own tags, a submitter, contact data and the like. They stay in
 * the project only so an export writes them back (ADR 003). The count is
 * the one the import summary gives, taken from the project as it is now.
 */

interface ExtensionRow {
  id: string;
  extensions: GedcomExtensionNode[] | null;
}

const flat = <T>(groups: ReadonlyMap<string, readonly T[]>): T[] =>
  [...groups.values()].flat();

/**
 * Every table with an `extensions` column, with where the snapshot holds
 * its rows. A test checks that no such table is missing.
 */
export const EXTENSION_TABLES: readonly (readonly [
  DomainTable,
  (snapshot: TreeSnapshot) => Iterable<ExtensionRow>,
])[] = [
  [persons, (snapshot) => snapshot.persons.values()],
  [personNames, (snapshot) => snapshot.names.values()],
  [families, (snapshot) => snapshot.families.values()],
  [familyChildren, (snapshot) => flat(snapshot.childrenByFamily)],
  [events, (snapshot) => snapshot.events.values()],
  [eventParticipants, (snapshot) => flat(snapshot.participantsByEvent)],
  [personAssociations, (snapshot) => flat(snapshot.associationsByPerson)],
  [places, (snapshot) => snapshot.places.values()],
  [repositories, (snapshot) => snapshot.repositories.values()],
  [sources, (snapshot) => snapshot.sources.values()],
  [citations, (snapshot) => snapshot.citations.values()],
  [citationLinks, (snapshot) => flat(snapshot.citationLinksByCitation)],
  [researchNotes, (snapshot) => snapshot.notes.values()],
  [mediaItems, (snapshot) => snapshot.media.values()],
  [mediaLinks, (snapshot) => flat(snapshot.mediaLinksByMedia)],
];

const extraRecordsOf = (snapshot: TreeSnapshot) =>
  parseStoredNodes(snapshot.meta.get(EXTRA_RECORDS_META_KEY));

/**
 * A note record of a file that several records point to became one note
 * per record. The export writes it once, so it counts once.
 */
const countNotes = (
  snapshot: TreeSnapshot,
  counts: Record<string, number>
): void => {
  const shared = { sharedNoteXrefs: new Set<string>(), sharedNotes: new Map() };
  for (const note of snapshot.notes.values()) {
    if (!note.extensions) {
      continue;
    }
    const before = shared.sharedNotes.size;
    const xref = sharedNoteXref(shared, note);
    if (xref === undefined || shared.sharedNotes.size > before) {
      countKept(note.extensions, counts);
    }
  }
};

/** How many kept structures of each tag the project holds. */
export const keptDetails = (snapshot: TreeSnapshot): Record<string, number> => {
  const counts: Record<string, number> = {};
  for (const [table, rowsOf] of EXTENSION_TABLES) {
    if (table === researchNotes) {
      countNotes(snapshot, counts);
      continue;
    }
    for (const row of rowsOf(snapshot)) {
      countKept(row.extensions ?? [], counts);
    }
  }
  for (const record of extraRecordsOf(snapshot)) {
    if (!isOwnSubmitter(record)) {
      counts[record.tag] = (counts[record.tag] ?? 0) + 1;
    }
  }
  return counts;
};

/**
 * Removes every kept structure, so an export no longer writes them. What
 * Urahn reads and shows stays, and so does its own submitter.
 */
export const removeKeptDetails = (tx: Tx, snapshot: TreeSnapshot): void => {
  for (const [table, rowsOf] of EXTENSION_TABLES) {
    for (const row of rowsOf(snapshot)) {
      if (row.extensions && holdsKept(row.extensions)) {
        tx.update(table, row.id, { extensions: withoutKept(row.extensions) });
      }
    }
  }
  const records = extraRecordsOf(snapshot);
  const own = records.filter(isOwnSubmitter);
  if (own.length !== records.length) {
    tx.setMeta(EXTRA_RECORDS_META_KEY, JSON.stringify(own));
  }
};
