import {
  LngLatBounds,
  Map as MapLibreMap,
  Marker,
  setWorkerUrl,
} from "maplibre-gl";
import type {
  DataDrivenPropertyValueSpecification,
  GeoJSONSource,
} from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { useEffect, useRef, useState } from "react";

export interface AtlasDot {
  key: string;
  lat: number;
  lng: number;
  count: number;
  /** Index of the family colour, -1 for the others. */
  family: number;
}

export interface AtlasArc {
  key: string;
  points: [number, number][];
  /** 0 = this year; older moves fade. */
  fade: number;
  family: number;
  /** A move across a sea or to another country. */
  journey: boolean;
}

export interface AtlasLabel {
  key: string;
  lat: number;
  lng: number;
  text: string;
  count: number;
}

export interface AtlasCanvasProps {
  dots: readonly AtlasDot[];
  arcs: readonly AtlasArc[];
  labels: readonly AtlasLabel[];
  /** The frame to show; the map glides there when it changes. */
  focus: [[number, number], [number, number]] | null;
  scheme: "light" | "dark";
  label: string;
  onError: () => void;
}

const STYLE_URL = {
  dark: "https://tiles.openfreemap.org/styles/dark",
  light: "https://tiles.openfreemap.org/styles/positron",
} as const;

setWorkerUrl(workerUrl);

const DOTS = "atlas-dots";
const ARCS = "atlas-arcs";
const JOURNEYS = "atlas-journeys";
const HEADS = "atlas-heads";
/** How long a new move takes to draw itself. */
const GROW_MS = 900;
const GLIDE_MS = 1400;

/** Resolves a colour token (which may be `light-dark(…)`) to a value MapLibre can read. */
const cssColor = (name: string, fallback: string): string => {
  const probe = document.createElement("span");
  probe.style.color = `var(${name}, ${fallback})`;
  document.body.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color || fallback;
};

const family = (index: number): string =>
  cssColor(`--urahn-family-${index}`, "#4450c8");

/** `match` expression from the family index to its colour. */
const familyColour = (): DataDrivenPropertyValueSpecification<string> => [
  "match",
  ["get", "family"],
  0,
  family(1),
  1,
  family(2),
  2,
  family(3),
  3,
  family(4),
  4,
  family(5),
  5,
  family(6),
  cssColor("--urahn-family-other", "#868e96"),
];

const dotData = (dots: readonly AtlasDot[]) => ({
  features: dots.map((dot) => ({
    geometry: { coordinates: [dot.lng, dot.lat], type: "Point" as const },
    properties: { count: dot.count, family: dot.family, key: dot.key },
    type: "Feature" as const,
  })),
  type: "FeatureCollection" as const,
});

/** The first part of an arc, `share` from 0 to 1. */
const partOf = (
  points: readonly [number, number][],
  share: number
): [number, number][] => {
  const count = Math.max(2, Math.ceil(points.length * share));
  return points.slice(0, count);
};

const arcData = (
  arcs: readonly AtlasArc[],
  growing: ReadonlyMap<string, number>
) => ({
  features: arcs.map((arc) => {
    const share = growing.get(arc.key) ?? 1;
    return {
      geometry: {
        coordinates: share < 1 ? partOf(arc.points, share) : arc.points,
        type: "LineString" as const,
      },
      properties: {
        family: arc.family,
        fade: arc.fade,
        journey: arc.journey,
        key: arc.key,
      },
      type: "Feature" as const,
    };
  }),
  type: "FeatureCollection" as const,
});

/** A bright point at the front of every arc that is still drawing. */
const headData = (
  arcs: readonly AtlasArc[],
  growing: ReadonlyMap<string, number>
) => ({
  features: arcs.flatMap((arc) => {
    const share = growing.get(arc.key);
    if (share === undefined || share >= 1) {
      return [];
    }
    const at = partOf(arc.points, share).at(-1);
    return at
      ? [
          {
            geometry: { coordinates: at, type: "Point" as const },
            properties: { family: arc.family },
            type: "Feature" as const,
          },
        ]
      : [];
  }),
  type: "FeatureCollection" as const,
});

const addLayers = (instance: MapLibreMap, scheme: "light" | "dark"): void => {
  const colour = familyColour();
  const edge = scheme === "dark" ? "#0b0c10" : "#ffffff";
  const none = new Map<string, number>();
  instance.addSource(ARCS, { data: arcData([], none), type: "geojson" });
  instance.addSource(DOTS, { data: dotData([]), type: "geojson" });
  instance.addSource(HEADS, { data: headData([], none), type: "geojson" });
  const opacity: DataDrivenPropertyValueSpecification<number> = [
    "interpolate",
    ["linear"],
    ["get", "fade"],
    0,
    0.9,
    1,
    0.1,
  ];
  instance.addLayer({
    filter: ["!", ["get", "journey"]],
    id: ARCS,
    layout: { "line-cap": "round", "line-join": "round" },
    paint: {
      "line-color": colour,
      "line-opacity": opacity,
      "line-width": ["interpolate", ["linear"], ["get", "fade"], 0, 3, 1, 1],
    },
    source: ARCS,
    type: "line",
  });
  // Journeys over sea and border are dashed, so they read as travel and
  // do not cover home with solid lines.
  instance.addLayer({
    filter: ["get", "journey"],
    id: JOURNEYS,
    layout: { "line-join": "round" },
    paint: {
      "line-color": colour,
      "line-dasharray": [1.5, 1.5],
      "line-opacity": opacity,
      "line-width": ["interpolate", ["linear"], ["get", "fade"], 0, 2.5, 1, 1],
    },
    source: ARCS,
    type: "line",
  });
  instance.addLayer({
    id: DOTS,
    paint: {
      "circle-color": colour,
      "circle-opacity": 0.88,
      "circle-radius": [
        "interpolate",
        ["linear"],
        ["get", "count"],
        1,
        4,
        10,
        11,
        50,
        22,
        120,
        32,
      ],
      "circle-stroke-color": edge,
      "circle-stroke-width": 1.5,
    },
    source: DOTS,
    type: "circle",
  });
  instance.addLayer({
    id: HEADS,
    paint: {
      "circle-color": colour,
      "circle-radius": 6,
      "circle-stroke-color": edge,
      "circle-stroke-width": 2,
    },
    source: HEADS,
    type: "circle",
  });
};

const labelElement = (text: string, count: number): HTMLElement => {
  const element = document.createElement("div");
  element.className = "urahn-atlas-label";
  const name = document.createElement("span");
  name.textContent = text;
  const number = document.createElement("span");
  number.textContent = String(count);
  element.append(name, number);
  return element;
};

/** Draws new moves bit by bit, with a point at their front. */
const growArcs = (
  map: MapLibreMap,
  arcs: readonly AtlasArc[],
  fresh: readonly AtlasArc[]
): (() => void) => {
  const arcSource = map.getSource<GeoJSONSource>(ARCS);
  const headSource = map.getSource<GeoJSONSource>(HEADS);
  const growing = new Map(fresh.map((arc) => [arc.key, 0]));
  const draw = () => {
    void arcSource?.setData(arcData(arcs, growing));
    void headSource?.setData(headData(arcs, growing));
  };
  draw();
  if (fresh.length === 0) {
    return () => {
      growing.clear();
    };
  }
  const start = performance.now();
  let frame = 0;
  const tick = (now: number) => {
    const share = Math.min(1, (now - start) / GROW_MS);
    // Fast from home, slow on arrival.
    const eased = 1 - (1 - share) ** 3;
    for (const key of growing.keys()) {
      growing.set(key, eased);
    }
    draw();
    if (share < 1) {
      frame = requestAnimationFrame(tick);
    }
  };
  frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(frame);
  };
};

/** Keeps one name tag per label on the map, moving none that stays. */
const syncLabels = (
  map: MapLibreMap,
  shown: Map<string, Marker>,
  labels: readonly AtlasLabel[]
): void => {
  const wanted = new Set(labels.map((item) => item.key));
  for (const [key, marker] of shown) {
    if (!wanted.has(key)) {
      marker.remove();
      shown.delete(key);
    }
  }
  for (const item of labels) {
    const known = shown.get(item.key);
    if (known) {
      // A place may carry another name in another year.
      const [name, number] = known.getElement().children;
      if (name) {
        name.textContent = item.text;
      }
      if (number) {
        number.textContent = String(item.count);
      }
      continue;
    }
    const marker = new Marker({
      anchor: "left",
      element: labelElement(item.text, item.count),
      offset: [12, 0],
    })
      .setLngLat([item.lng, item.lat])
      .addTo(map);
    shown.set(item.key, marker);
  }
};

/**
 * The family atlas map, on a globe: a dot per place where family lives in
 * the chosen year (larger for more people, coloured by the family most of
 * them belong to), the names of the biggest places, and an arc for every
 * recent move that draws itself when it happens. Updates its layers in
 * place, so dragging through the years stays smooth. Loaded on demand;
 * never import this module eagerly.
 */
const AtlasCanvas = ({
  dots,
  arcs,
  labels,
  focus,
  scheme,
  label,
  onError,
}: AtlasCanvasProps) => {
  const container = useRef<HTMLElement>(null);
  const [map, setMap] = useState<MapLibreMap | null>(null);
  const latest = useRef({ onError });
  const seenArcs = useRef(new Set<string>());
  const markers = useRef(new Map<string, Marker>());
  const framed = useRef(false);
  useEffect(() => {
    latest.current = { onError };
  });

  useEffect(() => {
    const node = container.current;
    if (!node) {
      throw new Error("The atlas container is not mounted");
    }
    let loaded = false;
    const instance = new MapLibreMap({
      attributionControl: { compact: true },
      center: [10, 50],
      container: node,
      dragRotate: false,
      pitchWithRotate: false,
      style: STYLE_URL[scheme],
      zoom: 4,
    });
    instance.touchZoomRotate.disableRotation();
    instance.on("style.load", () => {
      instance.setProjection({ type: "globe" });
    });
    instance.on("load", () => {
      loaded = true;
      addLayers(instance, scheme);
      setMap(instance);
    });
    instance.on("error", () => {
      if (!loaded) {
        latest.current.onError();
      }
    });
    const shown = markers.current;
    return () => {
      for (const marker of shown.values()) {
        marker.remove();
      }
      shown.clear();
      framed.current = false;
      setMap(null);
      instance.remove();
    };
  }, [scheme]);

  useEffect(() => {
    if (!(map && focus)) {
      return;
    }
    map.fitBounds(new LngLatBounds(focus[0], focus[1]), {
      animate: framed.current,
      duration: GLIDE_MS,
      maxZoom: 8,
      padding: 70,
    });
    framed.current = true;
  }, [map, focus]);

  useEffect(() => {
    void map?.getSource<GeoJSONSource>(DOTS)?.setData(dotData(dots));
  }, [map, dots]);

  useEffect(() => {
    const seen = seenArcs.current;
    const fresh = arcs.filter((arc) => arc.fade === 0 && !seen.has(arc.key));
    for (const arc of arcs) {
      seen.add(arc.key);
    }
    return map ? growArcs(map, arcs, fresh) : undefined;
  }, [map, arcs]);

  useEffect(() => {
    if (map) {
      syncLabels(map, markers.current, labels);
    }
  }, [map, labels]);

  return (
    <div className="absolute inset-0">
      <section aria-label={label} className="size-full" ref={container} />
    </div>
  );
};

export default AtlasCanvas;
