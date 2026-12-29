import { originalMedia } from "../../media/playback";
import { isTreatedAsLiving } from "../../snapshot/living";
import type { Person, TreeSnapshot } from "../../snapshot/types";
import { VOID_POINTER } from "../syntax/index.ts";
import type { GedcomNode } from "../syntax/index.ts";
import { inIdOrder, isHeldBack, todayOf } from "./context.ts";
import type { GedcomExportOptions, XrefKind } from "./context.ts";

const XREF = /^@[^@#\s][^@\s]*@$/u;

const PREFIXES: Readonly<Record<XrefKind, string>> = {
  family: "F",
  media: "O",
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
const isExcludedPerson = (
  snapshot: TreeSnapshot,
  person: Person,
  options: GedcomExportOptions
): boolean =>
  Boolean(options.excludeLiving) &&
  (person.isPrivate ||
    isTreatedAsLiving(snapshot, person.id, todayOf(options)));

/** Left out with its people: a family none of whose members is written. */
const isExcludedFamily = (
  snapshot: TreeSnapshot,
  familyId: string,
  written: ReadonlySet<string>
): boolean => {
  const members = [
    ...(snapshot.partnersByFamily.get(familyId) ?? []).map(
      (partner) => partner.personId
    ),
    ...(snapshot.childrenByFamily.get(familyId) ?? []).map(
      (link) => link.childId
    ),
  ];
  return members.length > 0 && !members.some((id) => written.has(id));
};

export interface XrefTable {
  xrefs: Record<XrefKind, Map<string, string>>;
  used: Set<string>;
  /** The number the search for a free xref goes on from, per kind. */
  next: Map<XrefKind, number>;
  excluded: Set<string>;
}

/** The rows that get a record; the xrefs of the others count as excluded. */
const withoutExcluded = <T extends XrefRow>(
  table: XrefTable,
  rows: readonly T[],
  isExcluded: (row: T) => boolean
): T[] => {
  const kept: T[] = [];
  for (const row of rows) {
    if (!isExcluded(row)) {
      kept.push(row);
    } else if (isUsableXref(row.gedcomXref)) {
      table.excluded.add(row.gedcomXref);
    }
  }
  return kept;
};

/** Next free generated xref of a kind: I1, I2, ... */
export const nextXref = (table: XrefTable, kind: XrefKind): string => {
  const prefix = PREFIXES[kind];
  for (let index = table.next.get(kind) ?? 1; ; index += 1) {
    const candidate = `@${prefix}${index}@`;
    if (!table.used.has(candidate)) {
      table.used.add(candidate);
      table.next.set(kind, index + 1);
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
    next: new Map(),
    used: new Set(),
    xrefs: {
      family: new Map(),
      media: new Map(),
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
  const persons = withoutExcluded(
    table,
    inIdOrder(snapshot.persons.values()),
    (person) => isExcludedPerson(snapshot, person, options)
  );
  const written = new Set(persons.map((person) => person.id));
  const families = withoutExcluded(
    table,
    inIdOrder(snapshot.families.values()),
    (family) =>
      isHeldBack(options, family) ||
      (Boolean(options.excludeLiving) &&
        isExcludedFamily(snapshot, family.id, written))
  );
  const media = withoutExcluded(
    table,
    // Derivatives (playback copies) are not exported.
    inIdOrder(originalMedia(snapshot.media.values())),
    (item) => isHeldBack(options, item)
  );
  const groups: [XrefKind, readonly XrefRow[]][] = [
    ["person", persons],
    ["family", families],
    ["source", inIdOrder(snapshot.sources.values())],
    ["repository", inIdOrder(snapshot.repositories.values())],
    ["media", media],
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
