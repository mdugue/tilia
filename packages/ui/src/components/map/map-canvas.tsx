import {
  LngLatBounds,
  Map as MapLibreMap,
  Marker,
  setWorkerUrl,
} from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { useEffect, useRef, useState } from "react";

export interface MapPoint {
  key: string;
  lat: number;
  lng: number;
  /** Text inside the pin (a stop number); empty for a plain dot. */
  badge: string;
  /** Accessible name and tooltip. */
  title: string;
  /** `minor` pins are smaller: related places around the main one. */
  tone: "main" | "minor";
  /** Coordinates of an enclosing place; drawn as an outline. */
  approximate: boolean;
}

export interface MapCanvasProps {
  points: readonly MapPoint[];
  /** Line through the points, as `[lng, lat]` pairs. */
  path?: readonly [number, number][];
  scheme: "light" | "dark";
  selectedKey?: string | null;
  /** The points the map is framed on; all of them when not given. */
  frameKeys?: readonly string[];
  onSelect?: (key: string) => void;
  onError: () => void;
  label: string;
}

const STYLE_URL = {
  dark: "https://tiles.openfreemap.org/styles/dark",
  light: "https://tiles.openfreemap.org/styles/positron",
} as const;

// The bundler cannot follow MapLibre's own relative worker path.
setWorkerUrl(workerUrl);

const PATH_ID = "urahn-path";
const SINGLE_ZOOM = 10;
const APPROXIMATE_ZOOM = 7;
const MAX_FIT_ZOOM = 13;
const FIT_PADDING = 56;
const WORLD_VIEW = { center: [10, 50] as [number, number], zoom: 3 };

const accentColor = (): string =>
  getComputedStyle(document.documentElement)
    .getPropertyValue("--urahn-map-line")
    .trim() || "#4450c8";

const pinElement = (
  point: MapPoint,
  onSelect: ((key: string) => void) | undefined
): HTMLElement => {
  const pin = document.createElement(onSelect ? "button" : "span");
  pin.className = "urahn-map-pin";
  pin.dataset.tone = point.tone;
  pin.dataset.key = point.key;
  if (point.approximate) {
    pin.dataset.approximate = "";
  }
  pin.textContent = point.badge;
  pin.title = point.title;
  if (pin instanceof HTMLButtonElement) {
    pin.type = "button";
    pin.setAttribute("aria-label", point.title);
    pin.addEventListener("click", () => {
      onSelect?.(point.key);
    });
  }
  return pin;
};

const frame = (map: MapLibreMap, points: readonly MapPoint[]): void => {
  const [first] = points;
  if (!first) {
    map.jumpTo(WORLD_VIEW);
    return;
  }
  if (points.length === 1) {
    map.jumpTo({
      center: [first.lng, first.lat],
      zoom: first.approximate ? APPROXIMATE_ZOOM : SINGLE_ZOOM,
    });
    return;
  }
  const bounds = new LngLatBounds();
  for (const point of points) {
    bounds.extend([point.lng, point.lat]);
  }
  map.fitBounds(bounds, {
    animate: false,
    maxZoom: MAX_FIT_ZOOM,
    padding: FIT_PADDING,
  });
};

const drawPath = (
  map: MapLibreMap,
  path: readonly [number, number][]
): void => {
  if (map.getLayer(PATH_ID)) {
    map.removeLayer(PATH_ID);
  }
  if (map.getSource(PATH_ID)) {
    map.removeSource(PATH_ID);
  }
  if (path.length < 2) {
    return;
  }
  map.addSource(PATH_ID, {
    data: {
      geometry: {
        coordinates: path.map((pair) => [...pair]),
        type: "LineString",
      },
      properties: {},
      type: "Feature",
    },
    type: "geojson",
  });
  map.addLayer({
    id: PATH_ID,
    layout: { "line-cap": "round", "line-join": "round" },
    paint: {
      "line-color": accentColor(),
      "line-dasharray": [1, 2],
      "line-opacity": 0.75,
      "line-width": 2,
    },
    source: PATH_ID,
    type: "line",
  });
};

const OVERLAP_DIGITS = 3;
const OVERLAP_STEP_PX = 16;

/**
 * Horizontal pixel offsets that fan out pins sharing (almost) the same
 * spot, such as a village and its church, so none hides another.
 */
const spreadOffsets = (points: readonly MapPoint[]): number[] => {
  const groups = new Map<string, number[]>();
  for (const [position, point] of points.entries()) {
    const spot = `${point.lat.toFixed(OVERLAP_DIGITS)}:${point.lng.toFixed(OVERLAP_DIGITS)}`;
    groups.set(spot, [...(groups.get(spot) ?? []), position]);
  }
  const offsets = points.map(() => 0);
  for (const members of groups.values()) {
    const start = -((members.length - 1) * OVERLAP_STEP_PX) / 2;
    for (const [rank, position] of members.entries()) {
      offsets[position] = start + rank * OVERLAP_STEP_PX;
    }
  }
  return offsets;
};

const markSelected = (
  pins: Iterable<HTMLElement>,
  selectedKey: string | null
): void => {
  for (const pin of pins) {
    if (pin.dataset.key === selectedKey) {
      pin.dataset.selected = "";
    } else {
      delete pin.dataset.selected;
    }
  }
};

/**
 * The map itself (MapLibre GL with OpenFreeMap vector tiles). Loaded on
 * demand through `MapFrame`; never import this module eagerly.
 */
const MapCanvas = ({
  points,
  path,
  scheme,
  selectedKey = null,
  frameKeys,
  onSelect,
  onError,
  label,
}: MapCanvasProps) => {
  const container = useRef<HTMLElement>(null);
  const [map, setMap] = useState<MapLibreMap | null>(null);
  const latest = useRef({ onError, onSelect, selectedKey });
  useEffect(() => {
    latest.current = { onError, onSelect, selectedKey };
  });

  useEffect(() => {
    const node = container.current;
    if (!node) {
      throw new Error("The map container is not mounted");
    }
    let loaded = false;
    const instance = new MapLibreMap({
      attributionControl: { compact: true },
      container: node,
      cooperativeGestures: true,
      dragRotate: false,
      pitchWithRotate: false,
      style: STYLE_URL[scheme],
      ...WORLD_VIEW,
    });
    instance.touchZoomRotate.disableRotation();
    instance.on("load", () => {
      loaded = true;
      // Start with the attribution folded behind its (i) button.
      const attribution = node.querySelector(".maplibregl-ctrl-attrib");
      attribution?.classList.remove("maplibregl-compact-show");
      attribution?.removeAttribute("open");
      setMap(instance);
    });
    instance.on("error", () => {
      // A failing tile is survivable; a style that never loads is not.
      if (!loaded) {
        latest.current.onError();
      }
    });
    return () => {
      setMap(null);
      instance.remove();
    };
  }, [scheme]);

  const selectable = onSelect !== undefined;
  useEffect(() => {
    const select = selectable
      ? (key: string) => {
          latest.current.onSelect?.(key);
        }
      : undefined;
    const offsets = spreadOffsets(points);
    const markers = map
      ? points.map((point, position) =>
          new Marker({
            element: pinElement(point, select),
            offset: [offsets[position] ?? 0, 0],
          })
            .setLngLat([point.lng, point.lat])
            .addTo(map)
        )
      : [];
    if (map) {
      drawPath(map, path ?? []);
      const framed = frameKeys
        ? points.filter((point) => frameKeys.includes(point.key))
        : points;
      frame(map, framed.length > 0 ? framed : points);
    }
    markSelected(
      markers.map((marker) => marker.getElement()),
      latest.current.selectedKey
    );
    return () => {
      for (const marker of markers) {
        marker.remove();
      }
    };
  }, [map, points, path, selectable, frameKeys]);

  useEffect(() => {
    markSelected(
      container.current?.querySelectorAll<HTMLElement>(".urahn-map-pin") ?? [],
      selectedKey
    );
  }, [selectedKey]);

  // MapLibre's stylesheet makes its container `position: relative`, so the
  // sizing sits on a wrapper.
  return (
    <div className="absolute inset-0">
      <section aria-label={label} className="size-full" ref={container} />
    </div>
  );
};

export default MapCanvas;
