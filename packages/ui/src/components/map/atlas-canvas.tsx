import { LngLatBounds, Map as MapLibreMap, setWorkerUrl } from "maplibre-gl";
import type { GeoJSONSource } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { useEffect, useRef, useState } from "react";

export interface AtlasDot {
  key: string;
  lat: number;
  lng: number;
  count: number;
}

export interface AtlasArc {
  key: string;
  points: [number, number][];
  /** 0 = this year; older moves fade. */
  fade: number;
}

export interface AtlasCanvasProps {
  dots: readonly AtlasDot[];
  arcs: readonly AtlasArc[];
  /** Every place that appears in some year, to frame the map once. */
  extent: readonly [number, number][];
  scheme: "light" | "dark";
  label: string;
  onError: () => void;
  onSelect?: (key: string) => void;
}

const STYLE_URL = {
  dark: "https://tiles.openfreemap.org/styles/dark",
  light: "https://tiles.openfreemap.org/styles/positron",
} as const;

setWorkerUrl(workerUrl);

const DOTS = "atlas-dots";
const ARCS = "atlas-arcs";

/** Resolves a colour token (which may be `light-dark(…)`) to a value MapLibre can read. */
const cssColor = (name: string, fallback: string): string => {
  const probe = document.createElement("span");
  probe.style.color = `var(${name}, ${fallback})`;
  document.body.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color || fallback;
};

const dotData = (dots: readonly AtlasDot[]) => ({
  features: dots.map((dot) => ({
    geometry: { coordinates: [dot.lng, dot.lat], type: "Point" as const },
    properties: { count: dot.count, key: dot.key },
    type: "Feature" as const,
  })),
  type: "FeatureCollection" as const,
});

const arcData = (arcs: readonly AtlasArc[]) => ({
  features: arcs.map((arc) => ({
    geometry: { coordinates: arc.points, type: "LineString" as const },
    properties: { fade: arc.fade, key: arc.key },
    type: "Feature" as const,
  })),
  type: "FeatureCollection" as const,
});

/**
 * The family atlas map: one dot per place where family lives in the chosen
 * year (larger for more people) and an arc for every recent move. Updates
 * its two layers in place, so dragging through the years stays smooth.
 * Loaded on demand; never import this module eagerly.
 */
const AtlasCanvas = ({
  dots,
  arcs,
  extent,
  scheme,
  label,
  onError,
  onSelect,
}: AtlasCanvasProps) => {
  const container = useRef<HTMLElement>(null);
  const [map, setMap] = useState<MapLibreMap | null>(null);
  const latest = useRef({ onError, onSelect });
  useEffect(() => {
    latest.current = { onError, onSelect };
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
    instance.on("load", () => {
      loaded = true;
      const line = cssColor("--urahn-atlas-arc", "#d9411f");
      const dot = cssColor("--urahn-map-line", "#4450c8");
      instance.addSource(ARCS, { data: arcData([]), type: "geojson" });
      instance.addSource(DOTS, { data: dotData([]), type: "geojson" });
      instance.addLayer({
        id: ARCS,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": line,
          "line-opacity": [
            "interpolate",
            ["linear"],
            ["get", "fade"],
            0,
            0.95,
            1,
            0.15,
          ],
          "line-width": [
            "interpolate",
            ["linear"],
            ["get", "fade"],
            0,
            3.5,
            1,
            1.5,
          ],
        },
        source: ARCS,
        type: "line",
      });
      instance.addLayer({
        id: DOTS,
        paint: {
          "circle-color": dot,
          "circle-opacity": 0.85,
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["get", "count"],
            1,
            5,
            10,
            14,
            50,
            26,
          ],
          "circle-stroke-color": scheme === "dark" ? "#0b0c10" : "#ffffff",
          "circle-stroke-width": 2,
        },
        source: DOTS,
        type: "circle",
      });
      instance.on("click", DOTS, (event) => {
        const key: unknown = event.features?.[0]?.properties?.key;
        if (typeof key === "string") {
          latest.current.onSelect?.(key);
        }
      });
      setMap(instance);
    });
    instance.on("error", () => {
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
    if (!map || extent.length === 0) {
      return;
    }
    const bounds = new LngLatBounds();
    for (const point of extent) {
      bounds.extend(point);
    }
    map.fitBounds(bounds, { animate: false, maxZoom: 9, padding: 60 });
  }, [map, extent]);

  useEffect(() => {
    void map?.getSource<GeoJSONSource>(DOTS)?.setData(dotData(dots));
  }, [map, dots]);

  useEffect(() => {
    void map?.getSource<GeoJSONSource>(ARCS)?.setData(arcData(arcs));
  }, [map, arcs]);

  return (
    <div className="absolute inset-0">
      <section aria-label={label} className="size-full" ref={container} />
    </div>
  );
};

export default AtlasCanvas;
