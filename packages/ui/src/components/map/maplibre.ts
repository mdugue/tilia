import { Map as MapLibreMap, setWorkerUrl } from "maplibre-gl";
import type { MapOptions } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";

/*
 * What both maps ask of MapLibre. Only modules that are loaded on demand
 * may import this one: it brings the library with it.
 */

// The bundler cannot follow MapLibre's own relative worker path.
setWorkerUrl(workerUrl);

/** North stays up: a map here is a picture, not a flight. */
export const FLAT = { dragRotate: false, pitchWithRotate: false } as const;

/** A map in its container; `null` where none can start (no WebGL). */
export const startMap = (options: MapOptions): MapLibreMap | null => {
  try {
    return new MapLibreMap(options);
  } catch {
    return null;
  }
};

/** Folds the names of the map's makers behind their (i) button. */
export const foldCredit = (map: MapLibreMap): void => {
  const credit = map.getContainer().querySelector(".maplibregl-ctrl-attrib");
  credit?.classList.remove("maplibregl-compact-show");
  credit?.removeAttribute("open");
};
