import type { GedcomExtensionNode, places } from "../../schema";
import { GOV_EXID_TYPE, LOCATION_TAG } from "../shared/places.ts";
import { childValue } from "../syntax/index.ts";
import type { GedcomNode } from "../syntax/index.ts";
import { newId, preserveShell } from "./context.ts";
import type { ImportContext, Row } from "./context.ts";

const COORDINATE = /^(?<hemisphere>[NSEW+-]?)\s*(?<degrees>\d+(?:\.\d+)?)$/iu;
const NEGATIVE_HEMISPHERES: ReadonlySet<string> = new Set(["S", "W", "-"]);
const KEY_SEPARATOR = "\u0000";
const MAX_PLACE_DEPTH = 32;

/** Reads "N51.34", "W13.5" or a signed decimal. */
export const parseCoordinate = (text: string | undefined): number | null => {
  const groups = COORDINATE.exec(text?.trim() ?? "")?.groups;
  if (!groups?.degrees) {
    return null;
  }
  const degrees = Number(groups.degrees);
  const isNegative = NEGATIVE_HEMISPHERES.has(
    (groups.hemisphere ?? "").toUpperCase()
  );
  return isNegative ? -degrees : degrees;
};

interface Level {
  name: string;
  /** Position in the original comma-separated list. */
  index: number;
}

const levelsOf = (value: string): Level[] => {
  const levels: Level[] = [];
  for (const [index, part] of value.split(",").entries()) {
    const name = part.trim();
    if (name !== "") {
      levels.push({ index, name });
    }
  }
  return levels;
};

const keyOf = (parentId: string | null | undefined, name: string): string =>
  `${parentId ?? ""}${KEY_SEPARATOR}${name}`;

/** Makes a place findable for PLAC lines that name it by its hierarchy. */
export const registerPlace = (
  ctx: ImportContext,
  place: Row<typeof places>
): void => {
  const key = keyOf(place.parentId, place.name);
  if (!ctx.placeRows.has(key)) {
    ctx.placeRows.set(key, place);
  }
};

/** Adds a historical or foreign-language name once per place. */
export const addPlaceName = (
  ctx: ImportContext,
  placeId: string,
  name: {
    name: string;
    language: string | null;
    dateValue?: string | null;
    dateSortMin?: number | null;
    dateSortMax?: number | null;
  }
): void => {
  const key = [placeId, name.name, name.language, name.dateValue].join(
    KEY_SEPARATOR
  );
  if (ctx.placeNameKeys.has(key)) {
    return;
  }
  ctx.placeNameKeys.add(key);
  ctx.rows.placeNames.push({ ...name, id: newId(), placeId });
};

const findOrCreate = (
  ctx: ImportContext,
  parentId: string | null,
  level: Level,
  levelCount: number
): Row<typeof places> => {
  const key = keyOf(parentId, level.name);
  const existing = ctx.placeRows.get(key);
  if (existing) {
    return existing;
  }
  const formType =
    ctx.placeForm.length === levelCount
      ? ctx.placeForm[level.index]
      : undefined;
  const row: Row<typeof places> = {
    extensions: null,
    govId: null,
    id: newId(),
    lat: null,
    lng: null,
    name: level.name,
    parentId,
    type: formType ?? "other",
  };
  ctx.placeRows.set(key, row);
  ctx.placesById.set(row.id, row);
  ctx.rows.places.push(row);
  return row;
};

/** Applies MAP to the place; false when it contradicts stored coordinates. */
export const applyMap = (
  place: Row<typeof places>,
  map: GedcomNode
): boolean => {
  const lat = parseCoordinate(childValue(map, "LATI"));
  const lng = parseCoordinate(childValue(map, "LONG"));
  const isPlain = map.children.every(
    (child) => child.tag === "LATI" || child.tag === "LONG"
  );
  if (lat === null || lng === null || !isPlain) {
    return false;
  }
  if (place.lat === null || place.lat === undefined) {
    place.lat = lat;
    place.lng = lng;
  }
  return place.lat === lat && place.lng === lng;
};

export const applyGov = (
  place: Row<typeof places>,
  gov: GedcomNode
): boolean => {
  if (!gov.value || gov.children.length > 0) {
    return false;
  }
  place.govId ??= gov.value;
  return place.govId === gov.value;
};

/** GEDCOM 7: the GOV id as `EXID` with the registered type. */
const applyGovExid = (place: Row<typeof places>, exid: GedcomNode): boolean => {
  const [type, ...others] = exid.children;
  const isGov =
    type?.tag === "TYPE" &&
    type.value === GOV_EXID_TYPE &&
    type.children.length === 0 &&
    others.length === 0;
  if (!(isGov && exid.value)) {
    return false;
  }
  place.govId ??= exid.value;
  return place.govId === exid.value;
};

/** The chain of a place, itself first. */
export const chainOf = (
  ctx: ImportContext,
  place: Row<typeof places>
): Row<typeof places>[] => {
  const chain: Row<typeof places>[] = [];
  let current: Row<typeof places> | undefined = place;
  while (current && chain.length < MAX_PLACE_DEPTH) {
    chain.push(current);
    current = current.parentId
      ? ctx.placesById.get(current.parentId)
      : undefined;
  }
  return chain;
};

/**
 * GEDCOM 7 `PLAC.TRAN`: the whole hierarchy in another language. Every
 * level that reads differently becomes a name of that place.
 */
const applyTranslation = (
  ctx: ImportContext,
  chain: readonly Row<typeof places>[],
  levels: readonly Level[],
  levelCount: number,
  tran: GedcomNode
): boolean => {
  const [lang, ...others] = tran.children;
  const translated = (tran.value ?? "").split(",").map((part) => part.trim());
  const isPlain =
    lang?.tag === "LANG" &&
    Boolean(lang.value) &&
    lang.children.length === 0 &&
    others.length === 0;
  const fits =
    translated.length === levelCount && chain.length === levels.length;
  if (!(isPlain && fits)) {
    return false;
  }
  for (const [position, level] of levels.entries()) {
    const place = chain[position];
    const name = translated[level.index];
    if (place && name && name !== place.name) {
      addPlaceName(ctx, place.id, { language: lang.value ?? null, name });
    }
  }
  return true;
};

/**
 * A parentless place record takes its jurisdictions from the first PLAC
 * line that names it and the levels above it.
 */
const adoptJurisdictions = (
  ctx: ImportContext,
  place: Row<typeof places>,
  levels: readonly Level[],
  levelCount: number
): void => {
  const [leaf] = levels;
  if (place.parentId || levels.length < 2 || leaf?.name !== place.name) {
    return;
  }
  let parent: Row<typeof places> | null = null;
  for (const level of levels.slice(1).toReversed()) {
    parent = findOrCreate(ctx, parent?.id ?? null, level, levelCount);
  }
  if (parent && !chainOf(ctx, parent).includes(place)) {
    place.parentId = parent.id;
    registerPlace(ctx, place);
  }
};

/** The place record a PLAC line points at with `_LOC @L1@`, if it exists. */
const linkedRecord = (
  ctx: ImportContext,
  plac: GedcomNode
): { link: GedcomNode; place: Row<typeof places> } | undefined => {
  for (const link of plac.children) {
    const place =
      link.tag === LOCATION_TAG && link.children.length === 0
        ? ctx.placeRecords.get(link.pointer ?? "")
        : undefined;
    if (place) {
      return { link, place };
    }
  }
  return undefined;
};

export interface ResolvedPlace {
  placeId: string | null;
  /** Unmapped substructures of the PLAC line, as a shell. */
  extensions: GedcomExtensionNode[];
}

type Detail = (place: Row<typeof places>, detail: GedcomNode) => boolean;

const DETAILS: ReadonlyMap<string, Detail> = new Map([
  ["MAP", applyMap],
  ["_GOV", applyGov],
  ["EXID", applyGovExid],
]);

/**
 * Resolves a PLAC structure to a place: the record it points at, else the
 * most specific row of its chain of jurisdictions, which are created from
 * the largest one down as needed.
 */
export const resolvePlace = (
  ctx: ImportContext,
  plac: GedcomNode
): ResolvedPlace => {
  const levels = levelsOf(plac.value ?? "");
  const levelCount = (plac.value ?? "").split(",").length;
  const linked = linkedRecord(ctx, plac);
  let place: Row<typeof places> | null = linked?.place ?? null;
  if (linked) {
    adoptJurisdictions(ctx, linked.place, levels, levelCount);
  } else {
    for (const level of levels.toReversed()) {
      place = findOrCreate(ctx, place?.id ?? null, level, levelCount);
    }
  }
  if (!place) {
    return {
      extensions: preserveShell(ctx, plac, plac.children),
      placeId: null,
    };
  }
  const found: Row<typeof places> = place;
  let chain: Row<typeof places>[] | undefined;
  const leftover = plac.children.filter((child) => {
    if (child === linked?.link) {
      return false;
    }
    if (child.tag === "TRAN") {
      chain ??= chainOf(ctx, found);
      return !applyTranslation(ctx, chain, levels, levelCount, child);
    }
    return !DETAILS.get(child.tag)?.(found, child);
  });
  return { extensions: preserveShell(ctx, plac, leftover), placeId: found.id };
};
