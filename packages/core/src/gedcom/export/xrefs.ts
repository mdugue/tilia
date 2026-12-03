import { originalMedia } from "../../media/playback";
import { jdnOfDate } from "../../sanity/context";
import { isTreatedAsLiving } from "../../snapshot/living";
import type { Person, TreeSnapshot } from "../../snapshot/types";
import type { GedcomNode } from "../syntax/index.ts";
import { inIdOrder } from "./context.ts";
import type { GedcomExportOptions, XrefKind } from "./context.ts";

const XREF = /^@[^@#\s][^@\s]*@$/u;
const VOID_POINTER = "@VOID@";

const PREFIXES: Readonly<Record<XrefKind, string>> = {
  family: "F",
  media: "O",
  note: "N",
  person: "I",
  place: "L",
  repository: "R",
  source: "S",
  submitter: "SUBM",
};

interface XrefRow {
  id: string;
  gedcomXref?: string | null;
}

export const isUsableXref = (xref: string | null | undefined): xref is string =>
  Boolean(xref) && XREF.test(xref ?? "") && xref !== VOID_POINTER;

/**
 * Left out of an export without the living: whoever is private, marked as
 * living, or not known to have died and young enough to be alive.
 */
export const isExcludedPerson = (
  snapshot: TreeSnapshot,
  person: Person,
  options: GedcomExportOptions
): boolean =>
  Boolean(options.excludeLiving) &&
  (person.isPrivate ||
    isTreatedAsLiving(
      snapshot,
      person.id,
      options.now ? jdnOfDate(options.now()) : undefined
    ));

export interface XrefTable {
  xrefs: Record<XrefKind, Map<string, string>>;
  used: Set<string>;
  excluded: Set<string>;
}

/** Next free generated xref of a kind: I1, I2, ... */
export const nextXref = (table: XrefTable, kind: XrefKind): string => {
  const prefix = PREFIXES[kind];
  for (let index = 1; ; index += 1) {
    const candidate = `@${prefix}${index}@`;
    if (!table.used.has(candidate)) {
      table.used.add(candidate);
      return candidate;
    }
  }
};

const reuse = (
  table: XrefTable,
  kind: XrefKind,
  rows: readonly XrefRow[]
): XrefRow[] => {
  const pending: XrefRow[] = [];
  for (const row of rows) {
    if (isUsableXref(row.gedcomXref) && !table.used.has(row.gedcomXref)) {
      table.used.add(row.gedcomXref);
      table.xrefs[kind].set(row.id, row.gedcomXref);
    } else {
      pending.push(row);
    }
  }
  return pending;
};

/**
 * Stable record ids: an imported `gedcomXref` is reused while it is unique
 * in the file, every other record gets a generated one.
 */
export const allocateXrefs = (
  snapshot: TreeSnapshot,
  options: GedcomExportOptions,
  extraRecords: readonly GedcomNode[]
): XrefTable => {
  const table: XrefTable = {
    excluded: new Set(),
    used: new Set(),
    xrefs: {
      family: new Map(),
      media: new Map(),
      note: new Map(),
      person: new Map(),
      place: new Map(),
      repository: new Map(),
      source: new Map(),
      submitter: new Map(),
    },
  };
  for (const record of extraRecords) {
    if (record.xref !== undefined) {
      table.used.add(record.xref);
    }
  }
  for (const note of snapshot.notes.values()) {
    if (isUsableXref(note.gedcomXref)) {
      table.used.add(note.gedcomXref);
    }
  }
  const persons: Person[] = [];
  for (const person of inIdOrder(snapshot.persons.values())) {
    if (isExcludedPerson(snapshot, person, options)) {
      if (isUsableXref(person.gedcomXref)) {
        table.excluded.add(person.gedcomXref);
      }
    } else {
      persons.push(person);
    }
  }
  const groups: [XrefKind, readonly XrefRow[]][] = [
    ["person", persons],
    ["family", inIdOrder(snapshot.families.values())],
    ["source", inIdOrder(snapshot.sources.values())],
    ["repository", inIdOrder(snapshot.repositories.values())],
    // Derivatives (playback copies) are not exported.
    ["media", inIdOrder(originalMedia(snapshot.media.values()))],
    ["place", inIdOrder(snapshot.places.values())],
  ];
  const pending = groups.map(([kind, rows]): [XrefKind, XrefRow[]] => [
    kind,
    reuse(table, kind, rows),
  ]);
  for (const [kind, rows] of pending) {
    for (const row of rows) {
      table.xrefs[kind].set(row.id, nextXref(table, kind));
    }
  }
  return table;
};
