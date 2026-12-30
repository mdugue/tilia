import { fromGedcom } from "../../dates";
import type { HistoricalDate } from "../../dates";
import { uuidv7 } from "../../ids";
import {
  citationLinks,
  citations,
  eventParticipants,
  events,
  families,
  familyChildren,
  familyPartners,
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
import type {
  GedcomExtensionNode,
  mediaItems,
  ParentRelation,
  PlaceType,
  TargetKind,
} from "../../schema";
import type { DomainTable } from "../../store/tables";
import type { InsertValues, PatchValues, RowStamps } from "../../store/tx";
import { toExtension } from "../shared/extensions.ts";
import { countKept } from "../shared/kept-nodes.ts";
import { isOwnSubmitter } from "../shared/meta.ts";
import { readStamp } from "../shared/stamps.ts";
import { childValue } from "../syntax/index.ts";
import type {
  GedcomDocument,
  GedcomNode,
  GedcomVersion,
} from "../syntax/index.ts";

export type Row<T extends DomainTable> = InsertValues<T> & { id: string };

export interface ImportRows {
  persons: Row<typeof persons>[];
  names: Row<typeof personNames>[];
  families: Row<typeof families>[];
  partners: Row<typeof familyPartners>[];
  children: Row<typeof familyChildren>[];
  places: Row<typeof places>[];
  placeNames: Row<typeof placeNames>[];
  events: Row<typeof events>[];
  participants: Row<typeof eventParticipants>[];
  associations: Row<typeof personAssociations>[];
  repositories: Row<typeof repositories>[];
  sources: Row<typeof sources>[];
  citations: Row<typeof citations>[];
  citationLinks: Row<typeof citationLinks>[];
  notes: Row<typeof researchNotes>[];
  mediaLinks: Row<typeof mediaLinks>[];
}

export interface Target {
  kind: TargetKind;
  id: string;
}

/**
 * A media file the mapping can link: its bytes were found and stored
 * before, or the file is named but did not come along (`missingPath`).
 */
export interface ResolvedMedia {
  mediaId: string;
  /** The FILE payload of a file whose bytes are not in this import. */
  missingPath?: string;
  width: number | null;
  height: number | null;
  /** The stored file is an image; unknown (false) for a missing one. */
  isPicture?: boolean;
  /** False when the same bytes were already catalogued. */
  isNew: boolean;
}

/** An item whose file did not come along, with the identities it was given. */
export interface MissingMedia extends ResolvedMedia {
  missingPath: string;
  uids: Set<string>;
}

/** One child-to-family link while both sides of it are being collected. */
export interface ChildLink {
  id: string;
  childId: string;
  pedigree?: ParentRelation;
  fatherRelation?: ParentRelation;
  motherRelation?: ParentRelation;
  /** `ADOP.FAMC.ADOP`: HUSB, WIFE or BOTH. */
  adoptedBy?: string;
  childExtensions: GedcomExtensionNode[];
  familyExtensions: GedcomExtensionNode[];
}

export interface FamilyState {
  target: Target;
  row: Row<typeof families>;
  extensions: GedcomExtensionNode[];
  /** Person ids in slot 1 and slot 2. */
  slots: [string | null, string | null];
  children: Map<string, ChildLink>;
}

/** An event with what is needed to pick primaries and attach associations. */
export interface MappedEvent {
  row: Row<typeof events>;
  participants: Row<typeof eventParticipants>[];
  isExplicitPrimary: boolean;
}

export interface PersonState {
  target: Target;
  row: Row<typeof persons>;
  extensions: GedcomExtensionNode[];
  nameCount: number;
  events: MappedEvent[];
  /** Individual-level ASSO structures, resolved after all events. */
  associations: GedcomNode[];
  /** The first name, base of `_MARNM` / `_AKA` variants. */
  firstName: Row<typeof personNames> | null;
}

export interface PendingFamilyRef {
  person: PersonState;
  node: GedcomNode;
}

export interface ImportContext {
  version: GedcomVersion;
  warnings: { line?: number; message: string }[];
  preserved: Record<string, number>;
  rows: ImportRows;
  personIds: Map<string, string>;
  familyIds: Map<string, string>;
  sourceIds: Map<string, string>;
  repositoryIds: Map<string, string>;
  noteRecords: Map<string, GedcomNode>;
  usedNoteRecords: Set<string>;
  mediaRecords: Map<string, GedcomNode>;
  /** Media items by OBJE record xref. */
  mediaByRecord: Map<string, ResolvedMedia[]>;
  /** Stored files by normalised FILE path. */
  mediaByPath: ReadonlyMap<string, ResolvedMedia>;
  mediaUpdates: Map<string, PatchValues<typeof mediaItems>>;
  mediaSortOrders: Map<string, number>;
  /** The media links of each person, in file order. */
  mediaLinksByPerson: Map<string, Row<typeof mediaLinks>[]>;
  /** Preferred media item per person (`_PRIM`, `_PHOTO`). */
  primaryMedia: Map<string, string>;
  /** The file says `_PRIM` (Y or N) or `_PHOTO` somewhere: it marks its portraits. */
  marksPortraits: boolean;
  /** Structures read and still kept as written (`readAndKept`). */
  readAndKept: Set<GedcomNode>;
  /** Items for files that are named but did not come along, by path. */
  missingMedia: Map<string, MissingMedia[]>;
  skippedMedia: number;
  /** The program that wrote the file (`HEAD.SOUR`), upper case. */
  sourceSystem: string;
  /** Whether "von Siemens" becomes particle and name. */
  splitSurnamePrefixes: boolean;
  /** The names whose surname was split that way. */
  splitNameIds: string[];
  persons: PersonState[];
  families: Map<string, FamilyState>;
  childRefs: PendingFamilyRef[];
  partnerRefs: PendingFamilyRef[];
  adoptionRefs: PendingFamilyRef[];
  /** Places by `parentId` + name. */
  placeRows: Map<string, Row<typeof places>>;
  placesById: Map<string, Row<typeof places>>;
  /** Places by the xref of their `_LOC` record. */
  placeRecords: Map<string, Row<typeof places>>;
  /** The `_LOC` records that became places. */
  placeRecordNodes: Set<GedcomNode>;
  /** Place names already known, by place, name, language and date. */
  placeNameKeys: Set<string>;
  /** Creation and change times read from `CREA` / `CHAN`, by row id. */
  stamps: Map<string, RowStamps>;
  placeForm: PlaceType[];
  /** Citations by their complete GEDCOM structure. */
  citationIds: Map<string, string>;
  /** Citations made by a use with answers, by their structure without QUAY. */
  answeredCitations: Map<string, Row<typeof citations>>;
  inlineSourceIds: Map<string, string>;
  extraRecords: GedcomNode[];
  header: GedcomNode | null;
  homePersonId: string | null;
}

/** Where the rows of a table sit in `ImportRows`; the media are kept apart. */
const ROWS_OF = new Map<DomainTable, keyof ImportRows>([
  [persons, "persons"],
  [personNames, "names"],
  [families, "families"],
  [familyPartners, "partners"],
  [familyChildren, "children"],
  [places, "places"],
  [placeNames, "placeNames"],
  [events, "events"],
  [eventParticipants, "participants"],
  [personAssociations, "associations"],
  [repositories, "repositories"],
  [sources, "sources"],
  [citations, "citations"],
  [citationLinks, "citationLinks"],
  [researchNotes, "notes"],
  [mediaLinks, "mediaLinks"],
]);

export const rowsOfTable = (
  rows: ImportRows,
  table: DomainTable
): readonly { id: string }[] => {
  const key = ROWS_OF.get(table);
  return key ? rows[key] : [];
};

/** Takes the rows with these ids out, from every table. */
export const dropRows = (rows: ImportRows, ids: ReadonlySet<string>): void => {
  for (const key of ROWS_OF.values()) {
    const list: { id: string }[] = rows[key];
    let kept = 0;
    for (const row of list) {
      if (!ids.has(row.id)) {
        list[kept] = row;
        kept += 1;
      }
    }
    list.length = kept;
  }
};

export const emptyRows = (): ImportRows => ({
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

export const createContext = (
  document: GedcomDocument,
  mediaByPath: ReadonlyMap<string, ResolvedMedia>,
  options: { splitSurnamePrefixes?: boolean } = {}
): ImportContext => ({
  missingMedia: new Map(),
  sourceSystem: "",
  splitNameIds: [],
  splitSurnamePrefixes: options.splitSurnamePrefixes ?? true,
  adoptionRefs: [],
  answeredCitations: new Map(),
  childRefs: [],
  citationIds: new Map(),
  extraRecords: [],
  families: new Map(),
  familyIds: new Map(),
  header: null,
  homePersonId: null,
  inlineSourceIds: new Map(),
  mediaByPath,
  mediaByRecord: new Map(),
  mediaRecords: new Map(),
  mediaLinksByPerson: new Map(),
  mediaSortOrders: new Map(),
  mediaUpdates: new Map(),
  noteRecords: new Map(),
  partnerRefs: [],
  personIds: new Map(),
  persons: [],
  placeForm: [],
  placeNameKeys: new Set(),
  placeRecordNodes: new Set(),
  placeRecords: new Map(),
  placeRows: new Map(),
  placesById: new Map(),
  marksPortraits: false,
  readAndKept: new Set(),
  primaryMedia: new Map(),
  preserved: {},
  repositoryIds: new Map(),
  rows: emptyRows(),
  skippedMedia: 0,
  sourceIds: new Map(),
  stamps: new Map(),
  usedNoteRecords: new Set(),
  version: document.version,
  warnings: [...document.warnings],
});

export const newId = (): string => uuidv7();

/** The date of a `DATE` with nothing below it but its `PHRASE`, else null. */
export const plainDateOf = (date: GedcomNode): HistoricalDate | null =>
  date.children.every(
    (child) => child.tag === "PHRASE" && child.children.length === 0
  )
    ? fromGedcom(date.value ?? "", childValue(date, "PHRASE"))
    : null;

/** Whether Family Tree Maker wrote the file, whose habits are its own. */
export const isFamilyTreeMaker = (ctx: ImportContext): boolean =>
  ctx.sourceSystem === "FTM";

export const warn = (ctx: ImportContext, message: string): void => {
  ctx.warnings.push({ message });
};

/**
 * Marks structures that Urahn reads and still keeps as written, so export
 * gives them back unchanged: they are not reported as unknown (a person's
 * `REFN`, shown by `referenceNumbersOf`; an adoption's `FAMC`).
 */
export const readAndKept = (
  ctx: ImportContext,
  nodes: readonly GedcomNode[]
): void => {
  for (const node of nodes) {
    ctx.readAndKept.add(node);
  }
};

/**
 * Converts unmapped structures for an `extensions` column and counts what
 * Urahn does not read (`countKept`): each structure once, by its tag.
 */
export const preserve = (
  ctx: ImportContext,
  nodes: readonly GedcomNode[]
): GedcomExtensionNode[] => {
  const extensions = nodes.map((node) => {
    const extension = toExtension(node);
    if (ctx.readAndKept.has(node)) {
      extension.read = true;
    }
    return extension;
  });
  countKept(extensions, ctx.preserved);
  return extensions;
};

/**
 * A stand-in for a structure read into fields, holding its children that
 * were kept (already through `preserve`). Export merges it back.
 */
export const shellNode = (
  owner: { tag: string; pointer?: string },
  children: GedcomExtensionNode[]
): GedcomExtensionNode => {
  const shell: GedcomExtensionNode = { children, shell: true, tag: owner.tag };
  if (owner.pointer !== undefined) {
    shell.pointer = owner.pointer;
  }
  return shell;
};

/** A structure Urahn read, kept only to be written back as it was. */
export const readExtension = (
  tag: string,
  value: string
): GedcomExtensionNode => ({ read: true, tag, value });

/**
 * Keeps the unmapped children of a mapped structure as a shell: a node
 * with the same tag (and pointer) but no value. Export merges it back.
 */
export const preserveShell = (
  ctx: ImportContext,
  owner: GedcomNode,
  leftover: readonly GedcomNode[]
): GedcomExtensionNode[] =>
  leftover.length === 0 ? [] : [shellNode(owner, preserve(ctx, leftover))];

export const orNull = <T>(list: readonly T[]): T[] | null =>
  list.length === 0 ? null : [...list];

/** Keeps whole level-0 records nothing else maps (SUBM, `_LOC`, ...). */
export const keepRecord = (ctx: ImportContext, record: GedcomNode): void => {
  // The submitter Urahn writes into its own files is nothing to report.
  if (!isOwnSubmitter(record)) {
    ctx.preserved[record.tag] = (ctx.preserved[record.tag] ?? 0) + 1;
  }
  ctx.extraRecords.push(record);
};

export type Handler<S> = (
  ctx: ImportContext,
  state: S,
  node: GedcomNode
) => boolean;

export type Handlers<S> = ReadonlyMap<string, Handler<S>>;

/**
 * Offers every child to the handler of its tag (or the fallback) and
 * returns the children nobody consumed, in file order.
 */
export const dispatch = <S>(
  ctx: ImportContext,
  state: S,
  children: readonly GedcomNode[],
  handlers: Handlers<S>,
  fallback?: Handler<S>
): GedcomNode[] => {
  const leftover: GedcomNode[] = [];
  for (const child of children) {
    const handler = handlers.get(child.tag) ?? fallback;
    if (!handler?.(ctx, state, child)) {
      leftover.push(child);
    }
  }
  return leftover;
};

/**
 * Reads the `CREA` / `CHAN` of the record with the given id into the time
 * it was created or last changed. Anything but a plain date and time is
 * left for `extensions`.
 */
export const readRecordStamp = (
  ctx: ImportContext,
  id: string,
  holder: GedcomNode
): boolean => {
  const key = holder.tag === "CREA" ? "createdAt" : "updatedAt";
  const at = readStamp(holder);
  const known = ctx.stamps.get(id) ?? {};
  if (at === null || known[key] !== undefined) {
    return false;
  }
  ctx.stamps.set(id, { ...known, [key]: at });
  return true;
};

/** `CHAN` / `CREA` of the record a state holds. */
export const stampField: Handler<{ row: { id: string } }> = (ctx, state, at) =>
  readRecordStamp(ctx, state.row.id, at);

/**
 * `UID`: the first one is the record's; a further one stays as it is and
 * counts as read, since it is another identity of the same record (D-105).
 */
export const takeUid = (
  ctx: ImportContext,
  holder: { uid?: string | null },
  uid: GedcomNode
): boolean => {
  if (!uid.value || uid.children.length > 0) {
    return false;
  }
  if (holder.uid) {
    readAndKept(ctx, [uid]);
    return false;
  }
  holder.uid = uid.value;
  return true;
};

export const uidField: Handler<{ row: { uid?: string | null } }> = (
  ctx,
  state,
  uid
) => takeUid(ctx, state.row, uid);
