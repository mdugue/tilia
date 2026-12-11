import { extensionOf, MISSING_FILE, mimeTypeOf } from "../../media/service";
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
import { META_KEYS } from "../../store/store";
import type { TreeStore } from "../../store/store";
import type { Tx } from "../../store/tx";
import { canonicaliseTags } from "../shared/extensions.ts";
import {
  EXTRA_RECORDS_META_KEY,
  IMPORT_TIMES_META_KEY,
  parseImportTimes,
  parseStoredNodes,
  URAHN_SUBMITTER_NAME,
} from "../shared/meta.ts";
import { parseGedcom } from "../syntax/index.ts";
import type {
  GedcomDocument,
  GedcomEncoding,
  GedcomNode,
  GedcomVersion,
} from "../syntax/index.ts";
import {
  createContext,
  keepRecord,
  newId,
  readAndKept,
  warn,
} from "./context.ts";
import type { ImportContext } from "./context.ts";
import { finishFamilies, mapFamily } from "./families.ts";
import { homePersonOf, readHeader } from "./header.ts";
import { storeMediaFiles } from "./media-files.ts";
import type { ImportServices } from "./media-files.ts";
import { choosePortraits, mapMediaRecords } from "./media.ts";
import { finishPerson, mapPerson } from "./persons.ts";
import { mapPlaceRecords } from "./place-records.ts";
import { mapRepository, mapSource } from "./sources.ts";

export interface GedcomImportOptions {
  fileName?: string;
  /**
   * Whether "von Siemens" in a surname becomes particle and name
   * (`splitSurnamePrefix`). Default true.
   */
  splitSurnamePrefixes?: boolean;
  /** Media bytes by archive path, from a GEDZIP. */
  mediaFiles?: ReadonlyMap<string, Uint8Array>;
}

export interface GedcomImportReport {
  version: GedcomVersion;
  rawVersion: string | null;
  encoding: GedcomEncoding;
  counts: {
    persons: number;
    families: number;
    events: number;
    places: number;
    sources: number;
    citations: number;
    repositories: number;
    notes: number;
    media: number;
  };
  /** Media that are catalogued without their file, of `counts.media`. */
  missingMediaFiles: number;
  /** The names whose surname was split into particle and name. */
  splitSurnameIds: string[];
  /** Syntax warnings and mapping warnings. */
  warnings: { line?: number; message: string }[];
  /** Tag -> number of structures kept as written but not read (each counted once, with what is under it). */
  preservedTags: Record<string, number>;
  /** `HEAD._HOME` / `_ROOT` if present, else the first INDI. */
  homePersonId: string | null;
}

type RecordMapper = (
  ctx: ImportContext,
  record: GedcomNode,
  id: string
) => void;

interface RecordKind {
  ids: (ctx: ImportContext) => Map<string, string>;
  map: RecordMapper;
}

/** Record types with a table, in the order they are mapped. */
const RECORD_KINDS: ReadonlyMap<string, RecordKind> = new Map([
  ["REPO", { ids: (ctx) => ctx.repositoryIds, map: mapRepository }],
  ["SOUR", { ids: (ctx) => ctx.sourceIds, map: mapSource }],
  ["INDI", { ids: (ctx) => ctx.personIds, map: mapPerson }],
  ["FAM", { ids: (ctx) => ctx.familyIds, map: mapFamily }],
]);

const NOTE_RECORD_TAGS: ReadonlySet<string> = new Set(["NOTE", "SNOTE"]);
const IGNORED_RECORD_TAGS: ReadonlySet<string> = new Set(["HEAD", "TRLR"]);

interface Assignment {
  record: GedcomNode;
  id: string;
}

/** Gives every mapped record its id first, so pointers resolve both ways. */
const assignIds = (
  ctx: ImportContext,
  records: readonly GedcomNode[]
): Map<string, Assignment[]> => {
  const assignments = new Map<string, Assignment[]>();
  for (const record of records) {
    const kind = RECORD_KINDS.get(record.tag);
    if (kind) {
      const id = newId();
      const ids = kind.ids(ctx);
      if (record.xref !== undefined && ids.has(record.xref)) {
        warn(
          ctx,
          `Record id ${record.xref} is used twice; pointers go to the first`
        );
      } else if (record.xref !== undefined) {
        ids.set(record.xref, id);
      }
      const list = assignments.get(record.tag) ?? [];
      list.push({ id, record });
      assignments.set(record.tag, list);
    }
  }
  return assignments;
};

const indexRecords = (
  ctx: ImportContext,
  records: readonly GedcomNode[]
): void => {
  for (const record of records) {
    if (record.tag === "HEAD" && !ctx.header) {
      readHeader(ctx, record);
    } else if (NOTE_RECORD_TAGS.has(record.tag) && record.xref !== undefined) {
      ctx.noteRecords.set(record.xref, record);
    } else if (record.tag === "OBJE" && record.xref !== undefined) {
      ctx.mediaRecords.set(record.xref, record);
    }
  }
};

const isMappedElsewhere = (ctx: ImportContext, record: GedcomNode): boolean => {
  const { tag, xref = "" } = record;
  return (
    IGNORED_RECORD_TAGS.has(tag) ||
    RECORD_KINDS.has(tag) ||
    ctx.placeRecordNodes.has(record) ||
    (tag === "OBJE" && ctx.mediaByRecord.has(xref)) ||
    (NOTE_RECORD_TAGS.has(tag) && ctx.usedNoteRecords.has(xref))
  );
};

/** The submitter Urahn writes into a 5.5.1 file itself: nothing to report. */
const isOwnSubmitter = (record: GedcomNode): boolean =>
  record.tag === "SUBM" &&
  record.children.length === 1 &&
  record.children[0]?.tag === "NAME" &&
  record.children[0].value === URAHN_SUBMITTER_NAME &&
  record.children[0].children.length === 0;

/** Level-0 records without a table are kept as they are. */
const keepOtherRecords = (
  ctx: ImportContext,
  records: readonly GedcomNode[]
): void => {
  for (const record of records) {
    if (isMappedElsewhere(ctx, record)) {
      continue;
    }
    if (isOwnSubmitter(record)) {
      readAndKept(ctx, [record]);
    }
    keepRecord(ctx, record);
  }
};

const mapDocument = (ctx: ImportContext, document: GedcomDocument): void => {
  const { records } = document;
  indexRecords(ctx, records);
  const assignments = assignIds(ctx, records);
  mapMediaRecords(ctx);
  mapPlaceRecords(ctx, records);
  for (const [tag, kind] of RECORD_KINDS) {
    for (const { id, record } of assignments.get(tag) ?? []) {
      kind.map(ctx, record, id);
    }
  }
  finishFamilies(ctx);
  choosePortraits(ctx);
  for (const person of ctx.persons) {
    finishPerson(ctx, person);
  }
  keepOtherRecords(ctx, records);
  ctx.homePersonId = homePersonOf(ctx);
  if (ctx.skippedMedia > 0) {
    warn(
      ctx,
      `${ctx.skippedMedia} media object(s) name no file and were kept as GEDCOM extensions only`
    );
  }
};

interface ExistingMeta {
  extraRecords: GedcomNode[];
  hasHomePerson: boolean;
  importTimes: number[];
}

const readExistingMeta = async (store: TreeStore): Promise<ExistingMeta> => {
  const { rows } = await store.adapter.query({
    params: [
      EXTRA_RECORDS_META_KEY,
      META_KEYS.homePersonId,
      IMPORT_TIMES_META_KEY,
    ],
    sql: "SELECT key, value FROM tree_meta WHERE key IN (?, ?, ?)",
  });
  const meta = new Map(
    rows.map(([key, value]) => [String(key), String(value)])
  );
  return {
    extraRecords: parseStoredNodes(meta.get(EXTRA_RECORDS_META_KEY)),
    hasHomePerson: Boolean(meta.get(META_KEYS.homePersonId)),
    importTimes: parseImportTimes(meta.get(IMPORT_TIMES_META_KEY)),
  };
};

const writeMeta = (
  tx: Tx,
  ctx: ImportContext,
  existing: ExistingMeta
): void => {
  // The time the records without a change date of their own are stamped with.
  tx.setMeta(
    IMPORT_TIMES_META_KEY,
    JSON.stringify([...existing.importTimes, tx.now])
  );
  if (ctx.header) {
    tx.setMeta(META_KEYS.gedcomHeader, JSON.stringify(ctx.header));
  }
  if (ctx.extraRecords.length > 0) {
    tx.setMeta(
      EXTRA_RECORDS_META_KEY,
      JSON.stringify([...existing.extraRecords, ...ctx.extraRecords])
    );
  }
  if (ctx.homePersonId && !existing.hasHomePerson) {
    tx.setMeta(META_KEYS.homePersonId, ctx.homePersonId);
  }
};

/** One atomic batch; parents before the rows that reference them. */
const writeRows = (tx: Tx, ctx: ImportContext): void => {
  const { rows } = ctx;
  // An item without a file is new: what describes it goes into its row.
  const missing = new Set<string>();
  tx.insertMany(
    mediaItems,
    [...ctx.missingMedia].map(([path, { mediaId }]) => {
      missing.add(mediaId);
      return {
        byteSize: 0,
        fileExtension: extensionOf(path),
        mimeType: mimeTypeOf(path),
        sha256: MISSING_FILE,
        ...ctx.mediaUpdates.get(mediaId),
        id: mediaId,
      };
    })
  );
  for (const [mediaId, patch] of ctx.mediaUpdates) {
    if (!missing.has(mediaId)) {
      tx.update(mediaItems, mediaId, patch);
    }
  }
  tx.insertMany(persons, rows.persons, ctx.stamps);
  tx.insertMany(personNames, rows.names);
  tx.insertMany(families, rows.families, ctx.stamps);
  tx.insertMany(familyPartners, rows.partners);
  tx.insertMany(familyChildren, rows.children);
  tx.insertMany(places, rows.places, ctx.stamps);
  tx.insertMany(placeNames, rows.placeNames);
  tx.insertMany(events, rows.events);
  tx.insertMany(eventParticipants, rows.participants);
  tx.insertMany(personAssociations, rows.associations);
  tx.insertMany(repositories, rows.repositories, ctx.stamps);
  tx.insertMany(sources, rows.sources, ctx.stamps);
  tx.insertMany(citations, rows.citations);
  tx.insertMany(citationLinks, rows.citationLinks);
  tx.insertMany(researchNotes, rows.notes);
  tx.insertMany(mediaLinks, rows.mediaLinks);
};

const buildReport = (
  ctx: ImportContext,
  document: GedcomDocument,
  mediaCount: number
): GedcomImportReport => ({
  counts: {
    citations: ctx.rows.citations.length,
    events: ctx.rows.events.length,
    families: ctx.rows.families.length,
    media: mediaCount + ctx.missingMedia.size,
    notes: ctx.rows.notes.length,
    persons: ctx.rows.persons.length,
    places: ctx.rows.places.length,
    repositories: ctx.rows.repositories.length,
    sources: ctx.rows.sources.length,
  },
  encoding: document.encoding,
  homePersonId: ctx.homePersonId,
  missingMediaFiles: ctx.missingMedia.size,
  preservedTags: Object.fromEntries(
    [...ctx.preserved].toSorted(([left], [right]) => left.localeCompare(right))
  ),
  rawVersion: document.rawVersion,
  splitSurnameIds: ctx.splitNameIds,
  version: document.version,
  warnings: ctx.warnings,
});

/**
 * Imports a GEDCOM 5.5.1 or 7.0 file into the tree, appending to what is
 * there. Everything is mapped in memory and written as one atomic batch;
 * structures without a column are preserved in `extensions`.
 */
export const importGedcom = async (
  services: ImportServices,
  bytes: Uint8Array,
  options: GedcomImportOptions = {}
): Promise<GedcomImportReport> => {
  const { store } = services;
  const document = parseGedcom(bytes);
  canonicaliseTags(document.records);
  const mediaByPath = await storeMediaFiles(
    services,
    document.records,
    options.mediaFiles
  );
  const existing = await readExistingMeta(store);
  const ctx = createContext(document, mediaByPath, options);
  mapDocument(ctx, document);
  await store.write(
    (tx) => {
      writeRows(tx, ctx);
      writeMeta(tx, ctx, existing);
    },
    { log: false, reindex: false }
  );
  await store.rebuildSearchIndex();
  const mediaIds = new Set(
    [...mediaByPath.values()].map((item) => item.mediaId)
  );
  return buildReport(ctx, document, mediaIds.size);
};
