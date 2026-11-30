export interface GeocodeHit {
  label: string;
  lat: number;
  lng: number;
}

const ENDPOINT = "https://nominatim.openstreetmap.org/search";
const LIMIT = 5;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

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
    if (
      typeof label === "string" &&
      Number.isFinite(lat) &&
      Number.isFinite(lng)
    ) {
      hits.push({ label, lat, lng });
    }
  }
  return hits;
};

/**
 * Looks a place name up at OpenStreetMap's Nominatim. Only ever called on
 * an explicit click: the query leaves the device.
 */
export const geocode = async (
  query: string,
  language: string
): Promise<GeocodeHit[]> => {
  const url = new URL(ENDPOINT);
  url.searchParams.set("q", query);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", String(LIMIT));
  url.searchParams.set("accept-language", language);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Geocoding failed with status ${response.status}`);
  }
  const payload: unknown = await response.json();
  return parseGeocodeHits(payload);
};
