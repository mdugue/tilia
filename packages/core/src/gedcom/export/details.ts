import { fromCanonical, toGedcom } from "../../dates";
import type { TargetKind } from "../../schema";
import type {
  Citation,
  MediaLink,
  Person,
  ResearchNote,
  ResearchTask,
} from "../../snapshot/types";
import { cropToPixels } from "../shared/media.ts";
import { node, pointerNode } from "../syntax/index.ts";
import type { GedcomNode } from "../syntax/index.ts";
import {
  hasExtension,
  inIdOrder,
  inSortOrder,
  isModern,
  markWritten,
  targetKeyOf,
  withExtensions,
  xrefOf,
} from "./context.ts";
import type { ExportContext } from "./context.ts";
import { isUsableXref } from "./xrefs.ts";

/** DATE in the dialect of the target version; PHRASE as a substructure. */
export const dateNode = (
  ctx: ExportContext,
  canonical: string | null | undefined,
  tag = "DATE"
): GedcomNode | undefined => {
  if (!canonical) {
    return undefined;
  }
  const { phrase, value } = toGedcom(fromCanonical(canonical), ctx.version);
  if (value === "" && phrase === undefined) {
    return undefined;
  }
  return node(tag, value, [
    phrase === undefined ? undefined : node("PHRASE", phrase),
  ]);
};

const HEMISPHERES = {
  LATI: ["N", "S"],
  LONG: ["E", "W"],
} as const;

const coordinate = (tag: "LATI" | "LONG", degrees: number): GedcomNode => {
  const [positive, negative] = HEMISPHERES[tag];
  return node(tag, `${degrees < 0 ? negative : positive}${Math.abs(degrees)}`);
};

const PLACE_SEPARATOR = ", ";
const MAX_PLACE_DEPTH = 32;

/** PLAC: the hierarchy most specific first, with MAP and `_GOV`. */
export const placeNode = (
  ctx: ExportContext,
  placeId: string | null,
  ownerExtensions: Parameters<typeof hasExtension>[0]
): GedcomNode | undefined => {
  const place = placeId ? ctx.snapshot.places.get(placeId) : undefined;
  if (!place) {
    return undefined;
  }
  const names: string[] = [];
  let current: typeof place | undefined = place;
  while (current && names.length < MAX_PLACE_DEPTH) {
    names.push(current.name);
    current = current.parentId
      ? ctx.snapshot.places.get(current.parentId)
      : undefined;
  }
  const hasMap = place.lat !== null && place.lng !== null;
  const map =
    hasMap && !hasExtension(ownerExtensions, "PLAC", "MAP")
      ? node("MAP", undefined, [
          coordinate("LATI", place.lat ?? 0),
          coordinate("LONG", place.lng ?? 0),
        ])
      : undefined;
  const gov =
    place.govId && !hasExtension(ownerExtensions, "PLAC", "_GOV")
      ? node("_GOV", place.govId)
      : undefined;
  return node("PLAC", names.join(PLACE_SEPARATOR), [map, gov]);
};

// --- Notes -----------------------------------------------------------------

const sharedKey = (note: ResearchNote): string =>
  JSON.stringify([note.gedcomXref, note.body, note.extensions]);

/** Pointer to the shared record of a note, registering it on first use. */
const sharedNoteXref = (
  ctx: ExportContext,
  note: ResearchNote
): string | undefined => {
  if (!isUsableXref(note.gedcomXref)) {
    return undefined;
  }
  const key = sharedKey(note);
  const known = ctx.sharedNotes.get(key);
  if (known) {
    return known.xref;
  }
  if (ctx.sharedNoteXrefs.has(note.gedcomXref)) {
    return undefined;
  }
  ctx.sharedNoteXrefs.add(note.gedcomXref);
  ctx.sharedNotes.set(key, { note, xref: note.gedcomXref });
  return note.gedcomXref;
};

/** Research notes of a record: inline, or pointers to shared notes. */
export const noteNodes = (
  ctx: ExportContext,
  kind: TargetKind,
  id: string
): GedcomNode[] => {
  const notes = ctx.snapshot.notesByTarget.get(targetKeyOf(kind, id));
  return inIdOrder(notes).map((note) => {
    markWritten(ctx, note.id);
    const xref = sharedNoteXref(ctx, note);
    if (xref) {
      return pointerNode(isModern(ctx) ? "SNOTE" : "NOTE", xref);
    }
    return node("NOTE", note.body, withExtensions(ctx, [], note.extensions));
  });
};

/** The records of all shared notes referenced so far, ordered by xref. */
export const sharedNoteRecords = (ctx: ExportContext): GedcomNode[] =>
  [...ctx.sharedNotes.values()]
    .toSorted((left, right) => left.xref.localeCompare(right.xref))
    .map(({ note, xref }) => ({
      ...node(
        isModern(ctx) ? "SNOTE" : "NOTE",
        note.body,
        withExtensions(ctx, [], note.extensions)
      ),
      xref,
    }));

// --- Media links -----------------------------------------------------------

const cropNode = (
  ctx: ExportContext,
  link: MediaLink
): GedcomNode | undefined => {
  const { height, width } = ctx.snapshot.media.get(link.mediaId) ?? {};
  if (!link.cropRect) {
    return undefined;
  }
  if (!(width && height)) {
    ctx.warnings.push(
      `Crop region of media link ${link.id} was skipped: the image size is unknown`
    );
    return undefined;
  }
  const crop = cropToPixels(link.cropRect, { height, width });
  return node("CROP", undefined, [
    node("TOP", String(crop.top)),
    node("LEFT", String(crop.left)),
    node("HEIGHT", String(crop.height)),
    node("WIDTH", String(crop.width)),
  ]);
};

/** OBJE pointers of a record, with TITL, CROP and the `_PRIM` flag. */
export const mediaNodes = (
  ctx: ExportContext,
  kind: TargetKind,
  id: string,
  person?: Person
): GedcomNode[] => {
  const links = ctx.snapshot.mediaLinksByTarget.get(targetKeyOf(kind, id));
  const nodes: GedcomNode[] = [];
  let hasPrimary = false;
  for (const link of inSortOrder(links)) {
    const xref = xrefOf(ctx, "media", link.mediaId);
    if (xref) {
      markWritten(ctx, link.id);
      const isPrimary: boolean =
        !hasPrimary && person?.primaryMediaId === link.mediaId;
      hasPrimary ||= isPrimary;
      const children = [
        link.caption ? node("TITL", link.caption) : undefined,
        cropNode(ctx, link),
        isPrimary ? node("_PRIM", "Y") : undefined,
      ].filter((child) => child !== undefined);
      nodes.push(
        pointerNode(
          "OBJE",
          xref,
          withExtensions(ctx, children, link.extensions)
        )
      );
    }
  }
  const photo = hasPrimary
    ? undefined
    : xrefOf(ctx, "media", person?.primaryMediaId);
  if (photo) {
    nodes.push(pointerNode("_PHOTO", photo));
  }
  return nodes;
};

// --- Citations -------------------------------------------------------------

const citationNode = (
  ctx: ExportContext,
  citation: Citation
): GedcomNode | undefined => {
  const xref = xrefOf(ctx, "source", citation.sourceId);
  if (!xref) {
    return undefined;
  }
  const date = dateNode(ctx, citation.dateValue);
  const status =
    citation.transcriptionStatus === "manual"
      ? undefined
      : node("_TSTAT", citation.transcriptionStatus);
  const text = citation.transcription
    ? node("TEXT", citation.transcription, [status])
    : undefined;
  const children = [
    citation.page ? node("PAGE", citation.page) : undefined,
    date || text ? node("DATA", undefined, [date, text]) : undefined,
    citation.quality === null
      ? undefined
      : node("QUAY", String(citation.quality)),
    citation.url ? node("_URL", citation.url) : undefined,
    citation.note ? node("NOTE", citation.note) : undefined,
    ...mediaNodes(ctx, "citation", citation.id),
    ...noteNodes(ctx, "citation", citation.id),
  ].filter((child) => child !== undefined);
  return pointerNode(
    "SOUR",
    xref,
    withExtensions(ctx, children, citation.extensions)
  );
};

/** Source citations of a record, in the order they were linked. */
export const citationNodes = (
  ctx: ExportContext,
  kind: TargetKind,
  id: string
): GedcomNode[] => {
  const links = ctx.snapshot.citationLinksByTarget.get(targetKeyOf(kind, id));
  const nodes: GedcomNode[] = [];
  for (const link of inIdOrder(links)) {
    const citation = ctx.snapshot.citations.get(link.citationId);
    const built = citation ? citationNode(ctx, citation) : undefined;
    if (built) {
      markWritten(ctx, link.id);
      nodes.push(...withExtensions(ctx, [built], link.extensions));
    }
  }
  return nodes;
};

/** Citations, media and notes: the tail of most structures. */
export const attachmentNodes = (
  ctx: ExportContext,
  kind: TargetKind,
  id: string,
  person?: Person
): GedcomNode[] => [
  ...citationNodes(ctx, kind, id),
  ...mediaNodes(ctx, kind, id, person),
  ...noteNodes(ctx, kind, id),
];

// --- Research tasks --------------------------------------------------------

export const taskChildren = (task: ResearchTask): GedcomNode[] =>
  [
    node("DESC", task.title),
    task.description ? node("NOTE", task.description) : undefined,
    task.status === "open" ? undefined : node("STAT", task.status),
    task.priority === "normal" ? undefined : node("_PRTY", task.priority),
  ].filter((child) => child !== undefined);

/** `_TODO` structures of a record. */
export const taskNodes = (
  ctx: ExportContext,
  kind: TargetKind,
  id: string
): GedcomNode[] => {
  const tasks = ctx.snapshot.tasksByTarget.get(targetKeyOf(kind, id));
  return inIdOrder(tasks).map((task) => {
    markWritten(ctx, task.id);
    return node("_TODO", undefined, taskChildren(task));
  });
};
