import type { MediaItem, TreeSnapshot } from "../../snapshot/types";
import { legacyTags, modernTags } from "../shared/extensions.ts";
import {
  EXTRA_RECORDS_META_KEY,
  IMPORT_TIMES_META_KEY,
  parseImportTimes,
  parseStoredNodes,
} from "../shared/meta.ts";
import { encodeGedcom, node, serializeGedcom } from "../syntax/index.ts";
import type { GedcomNode } from "../syntax/index.ts";
import { inIdOrder, todayOf } from "./context.ts";
import type {
  ExportContext,
  GedcomExportOptions,
  XrefKind,
} from "./context.ts";
import { sharedNoteRecords } from "./details.ts";
import { familyRecord } from "./families.ts";
import { headerRecord, submitterOf } from "./header.ts";
import { titlesNaming, withoutLeftOut, withoutUnreached } from "./left-out.ts";
import { personRecord } from "./persons.ts";
import { exportedPlaces, placeRecord } from "./places.ts";
import { mediaRecord, repositoryRecord, sourceRecord } from "./records.ts";
import { allocateXrefs, nextXref } from "./xrefs.ts";
import type { XrefTable } from "./xrefs.ts";

export type { GedcomExportOptions } from "./context.ts";

export interface GedcomExport {
  text: string;
  bytes: Uint8Array;
  records: GedcomNode[];
  /** The media items with a record in the file. */
  media: MediaItem[];
  warnings: string[];
  /**
   * In a file without the living: titles of pictures and sources that name
   * somebody it leaves out. They are in the file, and the caller says so.
   */
  tellingTitles: string[];
}

/** Rows GEDCOM has no structure for, as one warning per kind. */
const reportUnwritten = (ctx: ExportContext): void => {
  const { options, snapshot, written } = ctx;
  if (options.excludeLiving) {
    return;
  }
  const groups: [string, Iterable<{ id: string }>][] = [
    ["event(s) without an exported principal person", snapshot.events.values()],
    ["note(s) on records GEDCOM cannot annotate", snapshot.notes.values()],
    [
      "citation link(s) on records GEDCOM cannot cite from",
      [...snapshot.citationLinksByCitation.values()].flat(),
    ],
    [
      "media link(s) on records GEDCOM cannot link from",
      [...snapshot.mediaLinksByMedia.values()].flat(),
    ],
  ];
  for (const [label, rows] of groups) {
    const count = [...rows].filter((row) => !written.has(row.id)).length;
    if (count > 0) {
      ctx.warnings.push(`${count} ${label} were not exported`);
    }
  }
};

const createExportContext = (
  snapshot: TreeSnapshot,
  options: GedcomExportOptions,
  extraRecords: readonly GedcomNode[]
): { ctx: ExportContext; table: XrefTable } => {
  const table = allocateXrefs(snapshot, options, extraRecords);
  const ctx: ExportContext = {
    excludedXrefs: table.excluded,
    importTimes: new Set(
      parseImportTimes(snapshot.meta.get(IMPORT_TIMES_META_KEY))
    ),
    options,
    sharedNoteXrefs: new Set(),
    sharedNotes: new Map(),
    snapshot,
    todayJdn: todayOf(options),
    version: options.version,
    warnings: [],
    written: new Set(),
    placeLines: new Map(),
    xrefs: table.xrefs,
  };
  return { ctx, table };
};

/** The rows of a kind that get a record, in creation order. */
const included = <T extends { id: string }>(
  ctx: ExportContext,
  kind: XrefKind,
  rows: Iterable<T>
): T[] => inIdOrder(rows).filter((row) => ctx.xrefs[kind].has(row.id));

/**
 * Writes a tree snapshot as GEDCOM 5.5.1 or 7.0. Preserved extension
 * structures go back where they came from; see docs/adr/003.
 */
export const exportGedcom = (
  snapshot: TreeSnapshot,
  options: GedcomExportOptions
): GedcomExport => {
  const extraRecords = parseStoredNodes(
    snapshot.meta.get(EXTRA_RECORDS_META_KEY)
  );
  const { ctx, table } = createExportContext(snapshot, options, extraRecords);
  const foreign = withoutLeftOut(ctx, extraRecords);
  const submitter = submitterOf(ctx, foreign, () =>
    nextXref(table, "submitter")
  );
  // Evaluated first: they say which places an exported event happened at.
  const people = [
    ...included(ctx, "person", snapshot.persons.values()).map((person) =>
      personRecord(ctx, person)
    ),
    ...included(ctx, "family", snapshot.families.values()).map((family) =>
      familyRecord(ctx, family)
    ),
  ];
  const media = included(ctx, "media", snapshot.media.values());
  const rows: GedcomNode[] = [
    ...people,
    ...inIdOrder(snapshot.sources.values()).map((source) =>
      sourceRecord(ctx, source)
    ),
    ...inIdOrder(snapshot.repositories.values()).map((repository) =>
      repositoryRecord(ctx, repository)
    ),
    ...media.map((item) => mediaRecord(ctx, item)),
    ...exportedPlaces(ctx).map((place) => placeRecord(ctx, place)),
  ];
  // Evaluated last: shared notes are registered while the records above
  // are built.
  const sharedNotes = sharedNoteRecords(ctx);
  const all = [
    ...rows,
    ...sharedNotes,
    ...(submitter.stub ? [submitter.stub] : []),
    ...foreign,
  ];
  const body = options.excludeLiving
    ? withoutUnreached(ctx, all, {
        foreign: extraRecords,
        header: headerRecord(ctx, all, submitter.pointer),
        sharedNotes,
      })
    : all;
  const tellingTitles = options.excludeLiving ? titlesNaming(ctx, body) : [];
  if (options.version === "7.0") {
    modernTags(body);
  }
  const records = [
    headerRecord(ctx, body, submitter.pointer),
    ...body,
    node("TRLR"),
  ];
  if (options.version === "5.5.1") {
    legacyTags(records);
  }
  reportUnwritten(ctx);
  const text = serializeGedcom(records, { version: options.version });
  const written = new Set(body.map((record) => record.xref));
  return {
    bytes: encodeGedcom(text),
    media: media.filter((item) => written.has(ctx.xrefs.media.get(item.id))),
    records,
    tellingTitles,
    text,
    warnings: ctx.warnings,
  };
};
