import { AttributionControl, Map as MapLibreMap } from "maplibre-gl";
import type { StyleSpecification } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";

import { useLocale } from "../../i18n";
import { MAX_ZOOM, toGeo, toWorld } from "./camera";
import type { Camera } from "./camera";
import { FLAT, foldCredit } from "./maplibre";
import { STYLE_URL } from "./tiles";
import type { MapView } from "./view";
import { nameInWords } from "./words";

/** No picture at all, and no request: the paper the persons stand on. */
const PAPER: StyleSpecification = { layers: [], sources: {}, version: 8 };

const cameraOf = (map: MapLibreMap): Camera => ({
  ...toWorld(map.getCenter()),
  zoom: map.getZoom(),
});

export interface MapGroundProps {
  view: MapView;
  /** Everything that stands on the map; the ground takes it into itself. */
  overlay: HTMLElement;
  scheme: "light" | "dark";
  /** Without tiles nothing is fetched; dragging and zooming still work. */
  tiles: boolean;
  /** In a page that scrolls, one finger and the wheel stay with the page. */
  cooperative: boolean;
  /** The corner that is free for the names of the map's makers. */
  credit: "bottom-left" | "bottom-right";
  /** Places that are named on the map already; the picture leaves them out. */
  names: readonly string[];
  onFail: () => void;
}

/** With a slow network the map shows what it has after this. */
const TILES_MS = 2500;

/**
 * The map picture (MapLibre GL with OpenFreeMap vector tiles) and the hands
 * on it: drag, wheel, pinch. The view leads its camera and follows it.
 * Loaded on demand by `MapStage`; never import this module eagerly.
 */
const MapGround = ({
  view,
  overlay,
  scheme,
  tiles,
  cooperative,
  credit,
  names,
  onFail,
}: MapGroundProps) => {
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<MapLibreMap | null>(null);
  const locale = useLocale();
  /** The style is there; its tiles may still be on their way. */
  const styled = useRef(false);
  const [loaded, setLoaded] = useState(false);
  const fail = useRef(onFail);
  useEffect(() => {
    fail.current = onFail;
  });

  useEffect((): (() => void) | undefined => {
    const node = container.current;
    const home = overlay.parentElement;
    if (!node) {
      return undefined;
    }
    const start = view.camera();
    let instance: MapLibreMap;
    try {
      instance = new MapLibreMap({
        ...FLAT,
        attributionControl: false,
        center: toGeo(start),
        container: node,
        cooperativeGestures: cooperative,
        maxZoom: MAX_ZOOM,
        zoom: start.zoom,
      });
    } catch {
      // No WebGL: persons and ways stand on paper, the buttons still zoom.
      fail.current();
      return undefined;
    }
    instance.touchZoomRotate.disableRotation();
    instance.keyboard.disable();
    instance.addControl(new AttributionControl({ compact: true }), credit);
    // Inside the element that takes the gestures, so a drag that begins on
    // a person moves the map as well.
    instance.getCanvasContainer().append(overlay);
    let own = false;
    view.setGround({
      jump: (camera) => {
        own = true;
        instance.jumpTo({ center: toGeo(camera), zoom: camera.zoom });
        own = false;
        return cameraOf(instance);
      },
    });
    instance.on("move", ({ originalEvent }) => {
      if (!own) {
        view.follow(cameraOf(instance), originalEvent !== undefined);
      }
    });
    // The map exists only now; what it shows is the next effect's matter.
    // oxlint-disable-next-line react/set-state-in-effect
    setMap(instance);
    return () => {
      view.setGround(null);
      home?.append(overlay);
      setMap(null);
      instance.remove();
    };
  }, [view, overlay, cooperative, credit]);

  useEffect((): (() => void) | undefined => {
    if (!map) {
      return undefined;
    }
    styled.current = false;
    if (!tiles) {
      map.setStyle(PAPER, { diff: false });
      return undefined;
    }
    let began = false;
    // Seen once it is a picture: an empty grey first would only flash.
    let patience: ReturnType<typeof setTimeout> | undefined;
    const show = () => {
      if (began) {
        setLoaded(true);
      }
    };
    const ready = () => {
      began = true;
      styled.current = true;
      patience = setTimeout(show, TILES_MS);
      foldCredit(map);
    };
    // A failing tile is survivable; a style that never loads is not.
    const failed = () => {
      if (!began) {
        fail.current();
      }
    };
    map.on("style.load", ready);
    map.on("idle", show);
    map.on("error", failed);
    map.setStyle(STYLE_URL[scheme], { diff: false });
    return () => {
      map.off("style.load", ready);
      map.off("idle", show);
      map.off("error", failed);
      clearTimeout(patience);
    };
  }, [map, scheme, tiles]);

  useEffect((): (() => void) | undefined => {
    if (!map || !tiles) {
      return undefined;
    }
    const speak = () => {
      nameInWords(map, locale, names);
    };
    if (styled.current) {
      speak();
    }
    map.on("style.load", speak);
    return () => {
      map.off("style.load", speak);
    };
  }, [map, tiles, locale, names]);

  // MapLibre's stylesheet makes its container `position: relative`, so the
  // sizing sits on a wrapper.
  return (
    <div
      className="urahn-map-ground absolute inset-0"
      data-shown={loaded || !tiles}
    >
      <div className="size-full" ref={container} />
    </div>
  );
};

export default MapGround;
