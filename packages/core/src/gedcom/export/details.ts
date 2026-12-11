import { fromCanonical, toGedcom } from "../../dates";
import { quayOf } from "../../evidence/quality";
import type { TargetKind } from "../../schema";
import { placeChain } from "../../snapshot/selectors";
import type {
  Citation,
  CitationLink,
  MediaLink,
  Person,
  Place,
  ResearchNote,
} from "../../snapshot/types";
import { cropToPixels } from "../shared/media.ts";
import { GOV_EXID_TYPE, LOCATION_TAG } from "../shared/places.ts";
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
import type { ExportContext, PlaceLine } from "./context.ts";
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
export const mapNode = (lat: number, lng: number): GedcomNode =>
  node("MAP", undefined, [coordinate("LATI", lat), coordinate("LONG", lng)]);

/** Names without a validity, by language: what `PLAC.TRAN` can say. */
const translationsOf = (
  ctx: ExportContext,
  place: Place
): Map<string, string> => {
  const names = new Map<string, string>();
  for (const name of inIdOrder(ctx.snapshot.placeNamesByPlace.get(place.id))) {
    const isTranslation = name.language && !name.dateValue;
    if (isTranslation && !names.has(name.language ?? "")) {
      names.set(name.language ?? "", name.name);
    }
  }
  return names;
};

/** GEDCOM 7 `TRAN`: the hierarchy once per language one of its levels has. */
const translationNodes = (
  ctx: ExportContext,
  chain: readonly Place[]
): GedcomNode[] => {
  const levels = chain.map((place) => ({
    name: place.name,
    translations: translationsOf(ctx, place),
  }));
  const languages = new Set(
    levels.flatMap((level) => [...level.translations.keys()])
  );
  return [...languages]
    .toSorted((left, right) => left.localeCompare(right))
    .map((language) =>
      node(
        "TRAN",
        levels
          .map((level) => level.translations.get(language) ?? level.name)
          .join(PLACE_SEPARATOR),
        [node("LANG", language)]
      )
    );
};

/** The GOV id: a registered `EXID` in GEDCOM 7, `_GOV` (GEDCOM-L) before. */
const govNode = (ctx: ExportContext, govId: string): GedcomNode =>
  isModern(ctx)
    ? node("EXID", govId, [node("TYPE", GOV_EXID_TYPE)])
    : node("_GOV", govId);

/** Built once per place: events far outnumber the places they happen at. */
const placeLine = (ctx: ExportContext, place: Place): PlaceLine => {
  const known = ctx.placeLines.get(place.id);
  if (known) {
    return known;
  }
  const chain = placeChain(ctx.snapshot, place.id);
  const line = {
    translations: isModern(ctx) ? translationNodes(ctx, chain) : [],
    value: chain.map((level) => level.name).join(PLACE_SEPARATOR),
  };
  ctx.placeLines.set(place.id, line);
  return line;
};

/**
 * PLAC: the hierarchy most specific first, with the coordinates and the
 * GOV id for programs that read nothing else, and the pointer to the
 * place record that says the rest.
 */
export const placeNode = (
  ctx: ExportContext,
  placeId: string | null,
  ownerExtensions: Parameters<typeof hasExtension>[0]
): GedcomNode | undefined => {
  const place = placeId ? ctx.snapshot.places.get(placeId) : undefined;
  if (!place) {
    return undefined;
  }
  const has = (tag: string): boolean =>
    hasExtension(ownerExtensions, "PLAC", tag);
  const hasMap = place.lat !== null && place.lng !== null;
  const record = xrefOf(ctx, "place", place.id);
  const line = placeLine(ctx, place);
  markWritten(ctx, place.id);
  return node("PLAC", line.value, [
    hasMap && !has("MAP") ? mapNode(place.lat ?? 0, place.lng ?? 0) : undefined,
    place.govId && !has("_GOV") ? govNode(ctx, place.govId) : undefined,
    ...(has("TRAN") ? [] : line.translations),
    record ? pointerNode(LOCATION_TAG, record) : undefined,
  ]);
};

// --- Notes -----------------------------------------------------------------

const sharedNoteKey = (note: ResearchNote): string =>
  JSON.stringify([note.gedcomXref, note.body, note.extensions]);

/**
 * Pointer to the shared record of a note, registering it on first use.
 * Notes of the project with the same record and content are written once.
 */
export const sharedNoteXref = (
  ctx: Pick<ExportContext, "sharedNotes" | "sharedNoteXrefs">,
  note: ResearchNote
): string | undefined => {
  if (!isUsableXref(note.gedcomXref)) {
    return undefined;
  }
  const key = sharedNoteKey(note);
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

/** The links of a record in their order, a person's portrait first. */
const portraitFirst = <
  T extends { id: string; mediaId: string; sortOrder: number },
>(
  links: readonly T[] | undefined,
  portraitId: string | null | undefined
): T[] => {
  const ordered = inSortOrder(links);
  const portrait = portraitId
    ? ordered.find((link) => link.mediaId === portraitId)
    : undefined;
  return portrait && portrait !== ordered[0]
    ? [portrait, ...ordered.filter((link) => link !== portrait)]
    : ordered;
};

/**
 * OBJE pointers of a record, with TITL, CROP and the `_PRIM` flag. The
 * portrait leads: programs that do not read `_PRIM` take the first picture.
 */
export const mediaNodes = (
  ctx: ExportContext,
  kind: TargetKind,
  id: string,
  person?: Person
): GedcomNode[] => {
  const links = ctx.snapshot.mediaLinksByTarget.get(targetKeyOf(kind, id));
  const nodes: GedcomNode[] = [];
  let hasPrimary = false;
  for (const link of portraitFirst(links, person?.primaryMediaId)) {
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
  citation: Citation,
  link: CitationLink,
  tag: string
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
  const quay = quayOf({
    informant: link.informant,
    quality: citation.quality,
    sourceKind: citation.sourceKind,
  });
  const children = [
    citation.page ? node("PAGE", citation.page) : undefined,
    date || text ? node("DATA", undefined, [date, text]) : undefined,
    quay === null ? undefined : node("QUAY", String(quay)),
    citation.sourceKind
      ? node("_KIND", citation.sourceKind.toUpperCase())
      : undefined,
    link.informant ? node("_INFO", link.informant.toUpperCase()) : undefined,
    citation.url ? node("_URL", citation.url) : undefined,
    citation.note ? node("NOTE", citation.note) : undefined,
    ...mediaNodes(ctx, "citation", citation.id),
    ...noteNodes(ctx, "citation", citation.id),
  ].filter((child) => child !== undefined);
  return pointerNode(
    tag,
    xref,
    withExtensions(ctx, children, citation.extensions)
  );
};

/** Source citations of a record, in the order they were linked. */
export const citationNodes = (
  ctx: ExportContext,
  kind: TargetKind,
  id: string,
  /** `_SOUR` where GEDCOM has no SOUR, as under FAMC. */
  tag = "SOUR"
): GedcomNode[] => {
  const links = ctx.snapshot.citationLinksByTarget.get(targetKeyOf(kind, id));
  const nodes: GedcomNode[] = [];
  for (const link of inIdOrder(links)) {
    const citation = ctx.snapshot.citations.get(link.citationId);
    const built = citation ? citationNode(ctx, citation, link, tag) : undefined;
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
