import { originalMedia } from "../../media/playback";
import type { TreeSnapshot } from "../../snapshot/types";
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
import type { ExportContext, GedcomExportOptions } from "./context.ts";
import { sharedNoteRecords } from "./details.ts";
import { familyRecord } from "./families.ts";
import { headerRecord, submitterOf } from "./header.ts";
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
  warnings: string[];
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

const isIncluded = (ctx: ExportContext, row: { id: string }): boolean =>
  ctx.xrefs.person.has(row.id);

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
  const submitter = submitterOf(ctx, extraRecords, () =>
    nextXref(table, "submitter")
  );
  const persons = inIdOrder(snapshot.persons.values()).filter((person) =>
    isIncluded(ctx, person)
  );
  // Evaluated first: they say which places an exported event happened at.
  const people = [
    ...persons.map((person) => personRecord(ctx, person)),
    ...inIdOrder(snapshot.families.values()).map((family) =>
      familyRecord(ctx, family)
    ),
  ];
  const body: GedcomNode[] = [
    ...people,
    ...inIdOrder(snapshot.sources.values()).map((source) =>
      sourceRecord(ctx, source)
    ),
    ...inIdOrder(snapshot.repositories.values()).map((repository) =>
      repositoryRecord(ctx, repository)
    ),
    ...inIdOrder(originalMedia(snapshot.media.values())).map((item) =>
      mediaRecord(ctx, item)
    ),
    ...exportedPlaces(ctx).map((place) => placeRecord(ctx, place)),
    // Evaluated last: shared notes are registered while the records above
    // are built.
    ...sharedNoteRecords(ctx),
    ...(submitter.stub ? [submitter.stub] : []),
    ...extraRecords,
  ];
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
  return {
    bytes: encodeGedcom(text),
    records,
    text,
    warnings: ctx.warnings,
  };
};
