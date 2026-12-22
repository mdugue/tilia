import { isGedzip, unpackGedzip } from "../gedcom/gedzip.ts";
import { readGedcom } from "../gedcom/import/index.ts";
import type {
  GedcomImportOptions,
  GedcomReading,
} from "../gedcom/import/index.ts";
import type { ImportServices } from "../gedcom/import/media-files.ts";
import { pathValue } from "../gedcom/syntax/tree.ts";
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
import { buildSnapshot } from "../snapshot/build";
import type { TreeRows, TreeSnapshot } from "../snapshot/types";
import { newRow } from "../store/draft";
import type { DomainTable } from "../store/tables";

/** A file read for merging into the open tree: its rows and how they read. */
export interface IncomingTree {
  reading: GedcomReading;
  /** The file as a tree of its own, for pairing and for the page. */
  snapshot: TreeSnapshot;
}

/** Rows as the database would hold them once written. */
const filled = <T>(
  table: DomainTable,
  rows: readonly ({ id: string } & object)[],
  now: number
): T[] =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- newRow fills every column of `table`, which is what T selects
  rows.map((row) => newRow(table, { ...row }, now) as unknown as T);

/** The rows of a reading as a tree of its own. */
const incomingRows = (reading: GedcomReading, now: number): TreeRows => {
  const { rows } = reading;
  return {
    associations: filled(personAssociations, rows.associations, now),
    citationLinks: filled(citationLinks, rows.citationLinks, now),
    citations: filled(citations, rows.citations, now),
    eventParticipants: filled(eventParticipants, rows.participants, now),
    events: filled(events, rows.events, now),
    families: filled(families, rows.families, now),
    familyChildren: filled(familyChildren, rows.children, now),
    familyPartners: filled(familyPartners, rows.partners, now),
    media: filled(mediaItems, reading.media, now),
    mediaLinks: filled(mediaLinks, rows.mediaLinks, now),
    meta: [],
    names: filled(personNames, rows.names, now),
    notes: filled(researchNotes, rows.notes, now),
    persons: filled(persons, rows.persons, now),
    placeNames: filled(placeNames, rows.placeNames, now),
    // A family file holds no designs of posters.
    posterDesigns: [],
    places: filled(places, rows.places, now),
    repositories: filled(repositories, rows.repositories, now),
    sources: filled(sources, rows.sources, now),
  };
};

/**
 * Reads a GEDCOM file or a GEDZIP to merge into the open tree. Without `services` nothing is
 * stored, not even the files of a GEDZIP: that is how the page reads it
 * before the user decides. With them, as on saving, its files are stored.
 */
export const readIncoming = async (
  services: ImportServices | null,
  bytes: Uint8Array,
  options: GedcomImportOptions & { now: number }
): Promise<IncomingTree> => {
  const file = isGedzip(bytes)
    ? unpackGedzip(bytes, options)
    : { bytes, options };
  const reading = await readGedcom(services, file.bytes, file.options);
  return {
    reading,
    snapshot: buildSnapshot(incomingRows(reading, options.now)),
  };
};

/** What the head of a file says about where it comes from. */
export interface FileFacts {
  /** The program that wrote it, with its version. */
  program: string | null;
  /** When it was written, as the file says (`HEAD.DATE`). */
  written: string | null;
}

export const fileFactsOf = (reading: GedcomReading): FileFacts => {
  const head = reading.header;
  if (!head) {
    return { program: null, written: null };
  }
  const name = pathValue(head, "SOUR", "NAME") ?? pathValue(head, "SOUR");
  const version = pathValue(head, "SOUR", "VERS");
  return {
    program: name ? [name, version].filter(Boolean).join(" ") : null,
    written: pathValue(head, "DATE") ?? null,
  };
};
