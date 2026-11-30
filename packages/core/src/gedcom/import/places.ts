import type { GedcomExtensionNode, places } from "../../schema";
import { childValue, findChild } from "../syntax/index.ts";
import type { GedcomNode } from "../syntax/index.ts";
import { newId, preserveShell } from "./context.ts";
import type { ImportContext, Row } from "./context.ts";

const COORDINATE = /^(?<hemisphere>[NSEW+-]?)\s*(?<degrees>\d+(?:\.\d+)?)$/iu;
const NEGATIVE_HEMISPHERES: ReadonlySet<string> = new Set(["S", "W", "-"]);
const KEY_SEPARATOR = "\u0000";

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

const findOrCreate = (
  ctx: ImportContext,
  parentId: string | null,
  level: Level,
  levelCount: number
): Row<typeof places> => {
  const key = `${parentId ?? ""}${KEY_SEPARATOR}${level.name}`;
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
  ctx.rows.places.push(row);
  return row;
};

/** Applies MAP to the place; false when it contradicts stored coordinates. */
const applyMap = (place: Row<typeof places>, map: GedcomNode): boolean => {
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

const applyGov = (place: Row<typeof places>, gov: GedcomNode): boolean => {
  if (!gov.value || gov.children.length > 0) {
    return false;
  }
  place.govId ??= gov.value;
  return place.govId === gov.value;
};

export interface ResolvedPlace {
  placeId: string | null;
  /** Unmapped substructures of the PLAC line, as a shell. */
  extensions: GedcomExtensionNode[];
}

/**
 * Resolves a PLAC structure to the most specific row of a place chain,
 * creating the jurisdictions from the largest one down as needed.
 */
export const resolvePlace = (
  ctx: ImportContext,
  plac: GedcomNode
): ResolvedPlace => {
  const levels = levelsOf(plac.value ?? "");
  const levelCount = (plac.value ?? "").split(",").length;
  let place: Row<typeof places> | null = null;
  for (const level of levels.toReversed()) {
    place = findOrCreate(ctx, place?.id ?? null, level, levelCount);
  }
  if (!place) {
    return {
      extensions: preserveShell(ctx, plac, plac.children),
      placeId: null,
    };
  }
  const map = findChild(plac, "MAP");
  const gov = findChild(plac, "_GOV");
  const consumed = new Set<GedcomNode>();
  if (map && applyMap(place, map)) {
    consumed.add(map);
  }
  if (gov && applyGov(place, gov)) {
    consumed.add(gov);
  }
  const leftover = plac.children.filter((child) => !consumed.has(child));
  return { extensions: preserveShell(ctx, plac, leftover), placeId: place.id };
};
