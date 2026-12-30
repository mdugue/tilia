import { childValue } from "../syntax/index.ts";
import type { GedcomNode } from "../syntax/index.ts";

/** Level-0 place record of the GEDCOM-L addendum to GEDCOM 5.5.1. */
export const LOCATION_TAG = "_LOC";

/** `TYPE` of the link from a place record to the place it belongs to. */
export const POLITICAL_LINK = "POLI";

/** Registered `EXID.TYPE` of an id in the GOV gazetteer (gedcom.io). */
export const GOV_EXID_TYPE = "https://gov.genealogy.net/";

const COORDINATE = /^(?<hemisphere>[NSEW+-]?)\s*(?<degrees>\d+(?:\.\d+)?)$/iu;
const NEGATIVE_HEMISPHERES: ReadonlySet<string> = new Set(["S", "W", "-"]);
const MAX_LATITUDE = 90;
const MAX_LONGITUDE = 180;

/** Reads "N51.34", "W13.5" or a signed decimal, up to `max` degrees. */
const parseCoordinate = (
  text: string | undefined,
  max: number
): number | null => {
  const groups = COORDINATE.exec(text?.trim() ?? "")?.groups;
  const degrees = Number(groups?.degrees ?? Number.NaN);
  if (!(degrees <= max)) {
    return null;
  }
  const isNegative = NEGATIVE_HEMISPHERES.has(
    (groups?.hemisphere ?? "").toUpperCase()
  );
  return isNegative ? -degrees : degrees;
};

/** The point a `MAP` names, or null when it names none on the globe. */
export const coordinatesOf = (
  map: GedcomNode
): { lat: number; lng: number } | null => {
  const lat = parseCoordinate(childValue(map, "LATI"), MAX_LATITUDE);
  const lng = parseCoordinate(childValue(map, "LONG"), MAX_LONGITUDE);
  return lat === null || lng === null ? null : { lat, lng };
};
