import { isRecord } from "../../lib/stored";

export interface GeocodeHit {
  label: string;
  lat: number;
  lng: number;
}

const ENDPOINT = "https://nominatim.openstreetmap.org/search";
const LIMIT = 5;

/** Reads Nominatim's answer defensively; anything unexpected is dropped. */
export const parseGeocodeHits = (payload: unknown): GeocodeHit[] => {
  if (!Array.isArray(payload)) {
    return [];
  }
  const hits: GeocodeHit[] = [];
  for (const entry of payload) {
    if (!isRecord(entry)) {
      continue;
    }
    const lat = Number(entry.lat);
    const lng = Number(entry.lon);
    const label = entry.display_name;
    const seen =
      typeof label === "string" && hits.some((hit) => hit.label === label);
    if (
      typeof label === "string" &&
      !seen &&
      Number.isFinite(lat) &&
      Number.isFinite(lng)
    ) {
      hits.push({ label, lat, lng });
    }
  }
  return hits;
};

/**
 * Nominatim's own filter for inhabited places, from a state down to a
 * neighbourhood: "Berlin-Spandau" then finds the district, not the station
 * of that name.
 */
const SETTLEMENT = "settlement";

const search = async (
  query: string,
  language: string,
  featureType: string | null
): Promise<GeocodeHit[]> => {
  const url = new URL(ENDPOINT);
  url.searchParams.set("q", query);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", String(LIMIT));
  url.searchParams.set("accept-language", language);
  if (featureType !== null) {
    url.searchParams.set("featureType", featureType);
  }
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Geocoding failed with status ${response.status}`);
  }
  const payload: unknown = await response.json();
  return parseGeocodeHits(payload);
};

/**
 * Looks a place name up at OpenStreetMap's Nominatim. Only ever called on
 * an explicit click: the query leaves the device. Towns, districts and
 * regions are asked for first; only when none fits (a country, a church, a
 * cemetery) or the place is a building does everything else count.
 */
export const geocode = async (
  query: string,
  language: string,
  { building = false }: { building?: boolean } = {}
): Promise<GeocodeHit[]> => {
  if (!building) {
    const settlements = await search(query, language, SETTLEMENT);
    if (settlements.length > 0) {
      return settlements;
    }
  }
  return await search(query, language, null);
};
