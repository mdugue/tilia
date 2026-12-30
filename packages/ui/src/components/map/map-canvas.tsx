import { pushTo } from "@urahn/core";
import { LngLatBounds, Marker } from "maplibre-gl";
import type { LngLat, Map as MapLibreMap, MapMouseEvent } from "maplibre-gl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useLocale } from "../../i18n";
import { isOnEarth } from "./geo";
import { FLAT, foldCredit, startMap } from "./maplibre";
import { STYLE_URL } from "./tiles";
import { nameInWords } from "./words";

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
  scheme: "light" | "dark";
  selectedKey?: string | null;
  /** The points the map is framed on; all of them when not given. */
  frameKeys?: readonly string[];
  onSelect?: (key: string) => void;
  /**
   * Lets a point be put on the map by hand: the pin with this key is
   * dragged, or, while no pin has it, a click puts it there.
   */
  put?: { key: string; onPut: (at: { lat: number; lng: number }) => void };
  onError: () => void;
  label: string;
}

const SINGLE_ZOOM = 10;
const APPROXIMATE_ZOOM = 7;
const MAX_FIT_ZOOM = 13;
const FIT_PADDING = 56;

/** The pin a hand can move: that of the place itself, not of one around it. */
const isMovablePin = (point: MapPoint, putKey: string | null): boolean =>
  point.key === putKey && !point.approximate;

/** About ten metres: whoever keeps a put point may round it. */
const PUT_TOLERANCE = 0.0001;

const isAt = (point: MapPoint, spot: { lat: number; lng: number }): boolean =>
  Math.abs(point.lat - spot.lat) < PUT_TOLERANCE &&
  Math.abs(point.lng - spot.lng) < PUT_TOLERANCE;

/** So long a click waits: a second one means zooming in, not putting. */
const DOUBLE_CLICK_MS = 350;

/** Listens for a click that puts a point on the map; returns the end of it. */
const takeClicks = (
  map: MapLibreMap,
  onClick: (at: LngLat) => void
): (() => void) => {
  let waiting: ReturnType<typeof setTimeout> | null = null;
  const click = ({ lngLat, originalEvent }: MapMouseEvent) => {
    if (waiting !== null) {
      clearTimeout(waiting);
      waiting = null;
      return;
    }
    const { target } = originalEvent;
    // A press on another place's pin leads there.
    if (!(target instanceof Element && target.closest(".urahn-map-pin"))) {
      waiting = setTimeout(() => {
        waiting = null;
        onClick(lngLat);
      }, DOUBLE_CLICK_MS);
    }
  };
  map.on("click", click);
  map.getCanvas().style.cursor = "crosshair";
  return () => {
    map.off("click", click);
    clearTimeout(waiting ?? undefined);
    map.getCanvas().style.cursor = "";
  };
};

const WORLD_VIEW = { center: [10, 50] as [number, number], zoom: 3 };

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
    pushTo(groups, spot, position);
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
  points: given,
  scheme,
  selectedKey = null,
  frameKeys,
  onSelect,
  put,
  onError,
  label,
}: MapCanvasProps) => {
  // MapLibre throws at any other place, and the page with it.
  const points = useMemo(() => given.filter(isOnEarth), [given]);
  const container = useRef<HTMLElement>(null);
  const locale = useLocale();
  const [map, setMap] = useState<MapLibreMap | null>(null);
  const latest = useRef({ onError, onSelect, put, selectedKey });
  /** What the view was framed on last; the same again leaves it alone. */
  const framed = useRef<{ map: MapLibreMap; on: string } | null>(null);
  /** Where a hand put the pin: while it is there, the view stays too. */
  const putSpot = useRef<{ lat: number; lng: number } | null>(null);
  useEffect(() => {
    latest.current = { onError, onSelect, put, selectedKey };
  });

  useEffect((): (() => void) | undefined => {
    const node = container.current;
    if (!node) {
      throw new Error("The map container is not mounted");
    }
    let loaded = false;
    const instance = startMap({
      ...FLAT,
      attributionControl: { compact: true },
      container: node,
      cooperativeGestures: true,
      style: STYLE_URL[scheme],
      ...WORLD_VIEW,
    });
    if (!instance) {
      latest.current.onError();
      return undefined;
    }
    instance.touchZoomRotate.disableRotation();
    instance.on("load", () => {
      loaded = true;
      foldCredit(instance);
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

  useEffect(() => {
    if (map) {
      nameInWords(map, locale);
    }
  }, [map, locale]);

  const putKey = put?.key ?? null;
  const isPut = points.some((point) => isMovablePin(point, putKey));
  const takesClick = putKey !== null && !isPut;
  const putAt = useCallback((lngLat: LngLat) => {
    const { lat, lng } = lngLat.wrap();
    putSpot.current = { lat, lng };
    latest.current.put?.onPut({ lat, lng });
  }, []);
  useEffect(
    () => (map && takesClick ? takeClicks(map, putAt) : undefined),
    [map, takesClick, putAt]
  );

  const selectable = onSelect !== undefined;
  useEffect(() => {
    const select = selectable
      ? (key: string) => {
          latest.current.onSelect?.(key);
        }
      : undefined;
    const offsets = spreadOffsets(points);
    const markers = map
      ? points.map((point, position) => {
          const isMovable = isMovablePin(point, putKey);
          const marker = new Marker({
            draggable: isMovable,
            element: pinElement(point, select),
            // A pin that is put by hand stands exactly where it says.
            offset: [isMovable ? 0 : (offsets[position] ?? 0), 0],
          })
            .setLngLat([point.lng, point.lat])
            .addTo(map);
          if (isMovable) {
            marker.getElement().dataset.movable = "";
            marker.on("dragend", () => {
              putAt(marker.getLngLat());
            });
          }
          return marker;
        })
      : [];
    if (map) {
      const chosen = frameKeys
        ? points.filter((point) => frameKeys.includes(point.key))
        : points;
      const shown = chosen.length > 0 ? chosen : points;
      const on = JSON.stringify(
        shown.map(({ approximate, key, lat, lng }) => [
          key,
          lat,
          lng,
          approximate,
        ])
      );
      const spot = putSpot.current;
      const isWherePut =
        spot !== null &&
        points.some(
          (point) => isMovablePin(point, putKey) && isAt(point, spot)
        );
      const isNewMap = framed.current?.map !== map;
      if (isNewMap || (framed.current?.on !== on && !isWherePut)) {
        frame(map, shown);
      }
      framed.current = { map, on };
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
  }, [map, points, selectable, frameKeys, putKey, putAt]);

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
