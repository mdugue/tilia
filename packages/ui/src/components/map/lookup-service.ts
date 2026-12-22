import { isRecord } from "../../lib/stored";

/*
 * Which service looks places up. The usage policy of OpenStreetMap's
 * Nominatim asks that an app can be moved to another service without an
 * update, so the first lookup of a session asks our own site, which names
 * the service (`apps/site/public/place-lookup.json`). Nothing of the tree
 * goes there. Without an answer it stays with Nominatim.
 */
const SWITCH = "https://urahn.app/place-lookup.json";
const SWITCH_TIMEOUT_MS = 3000;

/** The service, or null while there is none to ask. */
export type LookupService = string | null;

export const NOMINATIM = "https://nominatim.openstreetmap.org/search";

let service: LookupService = NOMINATIM;
let asked = false;

export const lookupService = (): LookupService => service;

/** Reads the site's answer; anything unexpected changes nothing. */
export const parseService = (payload: unknown): LookupService => {
  if (!isRecord(payload)) {
    return NOMINATIM;
  }
  const { endpoint } = payload;
  if (endpoint === null) {
    return null;
  }
  return typeof endpoint === "string" &&
    URL.canParse(endpoint) &&
    new URL(endpoint).protocol === "https:"
    ? endpoint
    : NOMINATIM;
};

/** The service as the site names it now, asked once per session. */
export const currentService = async (): Promise<LookupService> => {
  if (!asked) {
    try {
      const response = await fetch(SWITCH, {
        signal: AbortSignal.timeout(SWITCH_TIMEOUT_MS),
      });
      if (response.ok) {
        const payload: unknown = await response.json();
        service = parseService(payload);
        asked = true;
      }
    } catch {
      // Offline or in the way: the next lookup asks again.
    }
  }
  return service;
};
