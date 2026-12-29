import type { GedcomExtensionNode } from "../../schema";
import { placeChain } from "../../snapshot/selectors";
import type { Place, PlaceName } from "../../snapshot/types";
import { fromExtension } from "../shared/extensions.ts";
import {
  coordinatesOf,
  LOCATION_TAG,
  POLITICAL_LINK,
} from "../shared/places.ts";
import { decodePlaceTypeHint, encodePlaceType } from "../shared/vocabulary.ts";
import { node, pointerNode } from "../syntax/index.ts";
import type { GedcomNode } from "../syntax/index.ts";
import {
  inIdOrder,
  piece,
  present,
  takeExtensions,
  withExtensions,
  xrefOf,
} from "./context.ts";
import type { ExportContext } from "./context.ts";
import { attachmentNodes, dateNode, mapNode } from "./details.ts";
import { stampNodes, uidNode } from "./stamps.ts";

const otherNameNode = (ctx: ExportContext, name: PlaceName): GedcomNode =>
  node("NAME", name.name, [
    dateNode(ctx, name.dateValue),
    piece("LANG", name.language),
  ]);

/**
 * NAME lines, the name of the place first. Where one of its other names
 * says since when or in which language that name holds, that line is the
 * first one; a plain line would only repeat it.
 */
const nameNodes = (ctx: ExportContext, place: Place): GedcomNode[] => {
  const names = inIdOrder(ctx.snapshot.placeNamesByPlace.get(place.id));
  const isDetailed = (name: PlaceName): boolean =>
    name.name === place.name && Boolean(name.dateValue || name.language);
  const first = names.find(isDetailed);
  return [
    first ? otherNameNode(ctx, first) : node("NAME", place.name),
    ...names
      .filter((name) => name !== first)
      .map((name) => otherNameNode(ctx, name)),
  ];
};

/** `TYPE`: only when the type does not follow from a kept hint. */
const typeNode = (place: Place): GedcomNode | undefined => {
  const hint = place.extensions?.find((extension) => extension.tag === "TYPE");
  const implied = decodePlaceTypeHint(hint?.value) ?? "other";
  return implied === place.type
    ? undefined
    : node("TYPE", encodePlaceType(place.type));
};

/** What the link to the parent said beyond `TYPE POLI`, kept by the import. */
const isParentDetail = (extension: GedcomExtensionNode): boolean =>
  extension.tag === LOCATION_TAG &&
  extension.pointer === undefined &&
  extension.value === undefined;

/** The place this one belongs to; `TYPE POLI` unless a kept type says more. */
const parentNode = (
  ctx: ExportContext,
  place: Place,
  details: readonly GedcomExtensionNode[]
): GedcomNode | undefined => {
  const xref = xrefOf(ctx, "place", place.parentId);
  if (!xref) {
    return undefined;
  }
  const kept = details.flatMap((detail) => detail.children ?? []);
  const isTyped = kept.some((child) => child.tag === "TYPE");
  return pointerNode(LOCATION_TAG, xref, [
    isTyped ? undefined : node("TYPE", POLITICAL_LINK),
    ...kept.map(fromExtension),
  ]);
};

const isMapOf = (place: Place, extension: GedcomExtensionNode): boolean => {
  const at =
    extension.tag === "MAP" ? coordinatesOf(fromExtension(extension)) : null;
  return at !== null && at.lat === place.lat && at.lng === place.lng;
};

/**
 * A place as a `_LOC` record of the GEDCOM-L addendum: what a PLAC line
 * cannot say (type, other names, the coordinates of every level, notes,
 * citations, media) and places no event happened at.
 */
export const placeRecord = (ctx: ExportContext, place: Place): GedcomNode => {
  const { id } = place;
  const { rest, taken } = takeExtensions(place.extensions, isParentDetail);
  // A MAP or _GOV the import kept may say the same, and more besides.
  const isMapKept = rest.some((extension) => isMapOf(place, extension));
  const isGovKept = rest.some(
    ({ tag, value }) => tag === "_GOV" && value === place.govId
  );
  const children = present([
    ...nameNodes(ctx, place),
    typeNode(place),
    isGovKept ? undefined : piece("_GOV", place.govId),
    isMapKept ? undefined : mapNode(place),
    parentNode(ctx, place, taken),
    uidNode(place),
    ...attachmentNodes(ctx, "place", id),
    ...stampNodes(ctx, place),
  ]);
  return {
    ...node(LOCATION_TAG, undefined, withExtensions(ctx, children, rest)),
    xref: xrefOf(ctx, "place", id),
  };
};

/**
 * The places to write. A file without living persons leaves out the places
 * only their events happened at.
 */
export const exportedPlaces = (ctx: ExportContext): Place[] => {
  const all = inIdOrder(ctx.snapshot.places.values());
  if (!ctx.options.excludeLiving) {
    return all;
  }
  const used = new Set<string>();
  for (const event of ctx.snapshot.events.values()) {
    if (event.placeId) {
      used.add(event.placeId);
    }
  }
  // A place only events of left-out persons happened at stays out, and with
  // it the places below it that no event names.
  const isLeftOut = (place: Place): boolean =>
    used.has(place.id) && !ctx.written.has(place.id);
  const kept = new Set<string>();
  for (const place of all) {
    const chain = placeChain(ctx.snapshot, place.id);
    if (ctx.written.has(place.id) || !chain.some(isLeftOut)) {
      for (const level of chain) {
        kept.add(level.id);
      }
    }
  }
  return all.filter((place) => kept.has(place.id));
};
