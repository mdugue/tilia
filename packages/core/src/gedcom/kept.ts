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
import type { ResearchNote, TreeSnapshot } from "../snapshot/types.ts";
import type { DomainTable } from "../store/tables.ts";
import type { Tx } from "../store/tx.ts";
import { sharedNoteKey } from "./export/details.ts";
import {
  EXTRA_RECORDS_META_KEY,
  isOwnSubmitter,
  parseStoredNodes,
} from "./shared/meta.ts";

/**
 * What a GEDCOM file held that Urahn keeps without showing it: another
 * program's own tags, a submitter, contact data and the like. They stay in
 * the project only so an export writes them back (ADR 003). This is the
 * same count the import summary gives, taken from the project as it is now.
 */

interface KeptRow {
  table: DomainTable;
  id: string;
  extensions: readonly GedcomExtensionNode[] | null;
}

const flat = <T>(groups: Iterable<readonly T[]>): T[] => [...groups].flat();

const rowsOf = (
  table: DomainTable,
  rows: Iterable<{ id: string; extensions: GedcomExtensionNode[] | null }>
): KeptRow[] =>
  [...rows].map(({ extensions, id }) => ({ extensions, id, table }));

/**
 * A note record of the file that several records point to became one note
 * per record; its kept details count once, as the export writes it once.
 */
const sharedOnce = (notes: Iterable<ResearchNote>): ResearchNote[] => {
  const seen = new Set<string>();
  return [...notes].filter((note) => {
    if (note.gedcomXref === null) {
      return true;
    }
    const key = sharedNoteKey(note);
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
};

/** Every row of the project that can carry kept structures. */
const keptRows = (
  snapshot: TreeSnapshot,
  notes: Iterable<ResearchNote> = snapshot.notes.values()
): KeptRow[] => [
  ...rowsOf(persons, snapshot.persons.values()),
  ...rowsOf(personNames, snapshot.names.values()),
  ...rowsOf(families, snapshot.families.values()),
  ...rowsOf(familyChildren, flat(snapshot.childrenByFamily.values())),
  ...rowsOf(events, snapshot.events.values()),
  ...rowsOf(eventParticipants, flat(snapshot.participantsByEvent.values())),
  ...rowsOf(personAssociations, flat(snapshot.associationsByPerson.values())),
  ...rowsOf(places, snapshot.places.values()),
  ...rowsOf(repositories, snapshot.repositories.values()),
  ...rowsOf(sources, snapshot.sources.values()),
  ...rowsOf(citations, snapshot.citations.values()),
  ...rowsOf(citationLinks, flat(snapshot.citationLinksByCitation.values())),
  ...rowsOf(researchNotes, notes),
  ...rowsOf(mediaItems, snapshot.media.values()),
  ...rowsOf(mediaLinks, flat(snapshot.mediaLinksByMedia.values())),
];

const countNodes = (
  nodes: readonly GedcomExtensionNode[],
  counts: Record<string, number>
): void => {
  for (const node of nodes) {
    if (node.read) {
      continue;
    }
    if (node.shell) {
      countNodes(node.children ?? [], counts);
      continue;
    }
    counts[node.tag] = (counts[node.tag] ?? 0) + 1;
  }
};

/** Leaves only what Urahn reads; null when nothing is left. */
const readOnly = (
  nodes: readonly GedcomExtensionNode[]
): GedcomExtensionNode[] | null => {
  const left: GedcomExtensionNode[] = [];
  for (const node of nodes) {
    if (node.read) {
      left.push(node);
    } else if (node.shell) {
      const children = readOnly(node.children ?? []);
      if (children) {
        left.push({ ...node, children });
      }
    }
  }
  return left.length === 0 ? null : left;
};

const extraRecordsOf = (snapshot: TreeSnapshot) =>
  parseStoredNodes(snapshot.meta.get(EXTRA_RECORDS_META_KEY));

/** How many kept structures of each tag the project holds. */
export const keptDetails = (snapshot: TreeSnapshot): Record<string, number> => {
  const counts: Record<string, number> = {};
  for (const row of keptRows(snapshot, sharedOnce(snapshot.notes.values()))) {
    countNodes(row.extensions ?? [], counts);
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
 * Urahn reads and shows stays.
 */
export const removeKeptDetails = (tx: Tx, snapshot: TreeSnapshot): void => {
  for (const row of keptRows(snapshot)) {
    if (!row.extensions) {
      continue;
    }
    const left = readOnly(row.extensions);
    if (JSON.stringify(left) !== JSON.stringify(row.extensions)) {
      tx.update(row.table, row.id, { extensions: left });
    }
  }
  const records = extraRecordsOf(snapshot);
  const own = records.filter(isOwnSubmitter);
  if (own.length !== records.length) {
    tx.setMeta(EXTRA_RECORDS_META_KEY, JSON.stringify(own));
  }
};
