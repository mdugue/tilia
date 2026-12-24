import { MapPinOffIcon } from "lucide-react";
import {
  createContext,
  lazy,
  Suspense,
  use,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  ComponentProps,
  KeyboardEvent,
  MouseEvent,
  ReactNode,
} from "react";
import { createPortal } from "react-dom";

import { useZoomActions, ZoomControls } from "../canvas/canvas-parts";
import { openContextMenu } from "../context-menu";
import type { MenuAction } from "../context-menu";
import { toGeo, worldSize } from "./camera";
import type { GeoPoint } from "./camera";
import { MapStageRoot } from "./items";
import { useNoTiles, useScheme } from "./tiles";
import { createMapView } from "./view";
import type { DrawMap, Inks, MapView } from "./view";

// MapLibre is large; only pages that show a map pay for it.
// oxlint-disable-next-line promise/prefer-await-to-then -- React.lazy takes a promise factory
const MapGround = lazy(async () => await import("./ground"));

const StageContext = createContext<MapView | null>(null);

/** The map a pin or a line stands on. */
export const useStage = (): MapView => {
  const view = use(StageContext);
  if (!view) {
    throw new Error("A pin or a line stands on a MapStage");
  }
  return view;
};

/** The camera and the pins of one map, for as long as its page is there. */
export const useMapView = (padding?: number): MapView =>
  useMemo(() => createMapView(padding), [padding]);

interface MapPinProps extends ComponentProps<"div"> {
  at: GeoPoint;
}

/** Something that stands at a point of the map; its corner is the point. */
export const MapPin = ({ at, className = "", ...props }: MapPinProps) => {
  const view = useStage();
  const ref = useRef<HTMLDivElement>(null);
  const { lat, lng } = at;
  useLayoutEffect(
    () =>
      ref.current ? view.place(ref.current, () => ({ lat, lng })) : undefined,
    [view, lat, lng]
  );
  return (
    <div
      {...props}
      className={`absolute top-0 left-0 ${className}`}
      ref={ref}
    />
  );
};

/** Lines on the map: `paint` is called whenever the camera moves. */
export const MapInk = ({ paint }: { paint: DrawMap }) => {
  const view = useStage();
  useLayoutEffect(() => view.draw(paint), [view, paint]);
  return null;
};

/** Lines of the paper stand at least this far apart, in pixels. */
const GRID_GAP = 90;
const GRID_STEPS = [30, 15, 10, 5, 2, 1, 0.5, 0.2, 0.1, 0.05, 0.02] as const;
const GRID_LAT = 75;
const FULL_TURN = 360;

/** Degrees of the earth, so persons without a map picture are somewhere. */
const drawGrid = (view: MapView): DrawMap => {
  const paint: DrawMap = (context, at, { quiet }) => {
    const camera = view.camera();
    const { width, height } = view.size();
    const scale = worldSize(camera.zoom);
    const step =
      GRID_STEPS.findLast(
        (degrees) => (degrees / FULL_TURN) * scale >= GRID_GAP
      ) ?? GRID_STEPS[0];
    const start = toGeo({
      x: camera.x - width / 2 / scale,
      y: Math.min(1, camera.y + height / 2 / scale),
    });
    const end = toGeo({
      x: camera.x + width / 2 / scale,
      y: Math.max(0, camera.y - height / 2 / scale),
    });
    context.strokeStyle = quiet;
    context.globalAlpha = 0.18;
    context.beginPath();
    const west = Math.ceil(start.lng / step) * step;
    for (let lng = west; lng <= end.lng; lng += step) {
      const { x } = at({ lat: 0, lng });
      context.moveTo(x, 0);
      context.lineTo(x, height);
    }
    const south = Math.max(-GRID_LAT, Math.ceil(start.lat / step) * step);
    for (let lat = south; lat <= Math.min(GRID_LAT, end.lat); lat += step) {
      const { y } = at({ lat, lng: 0 });
      context.moveTo(0, y);
      context.lineTo(width, y);
    }
    context.stroke();
  };
  return paint;
};

/** The element all pins stand in; the ground moves it into itself. */
const createHost = (): HTMLElement => {
  const element = document.createElement("div");
  element.className = "urahn-map-host";
  return element;
};

const NO_INKS: Inks = { line: "", paper: "", quiet: "", second: "" };

const INKS = {
  line: "var(--urahn-map-line)",
  paper: "var(--ui-background)",
  quiet: "var(--ui-muted-foreground)",
  second: "var(--urahn-map-second)",
} as const satisfies Record<keyof Inks, string>;

const isInk = (name: string | undefined): name is keyof Inks =>
  name !== undefined && name in INKS;

/** The colours as the browser works them out: a canvas knows no variables. */
const readInks = (probe: Element): Inks => {
  const inks = { ...NO_INKS };
  for (const element of probe.querySelectorAll<HTMLElement>("[data-ink]")) {
    const { ink } = element.dataset;
    if (isInk(ink)) {
      inks[ink] = getComputedStyle(element).color;
    }
  }
  return inks;
};

const ITEM_OR_CONTROL =
  "a, button, [role='button'], [data-slot='toolbar'], [data-map-item]";

/** The keys that move the view; the arrows go from person to person. */
const useViewKeys = (view: MapView) => (event: KeyboardEvent) => {
  if (event.ctrlKey || event.metaKey || event.altKey) {
    return;
  }
  const run = {
    "+": view.zoomIn,
    "-": view.zoomOut,
    "0": view.fit,
    "=": view.zoomIn,
  }[event.key];
  if (run) {
    event.preventDefault();
    run();
  }
};

interface MapStageProps {
  view: MapView;
  /** Accessible name of the map. */
  label: string;
  description?: string;
  /** What the map shows whole when it opens and when it is asked to. */
  points: readonly GeoPoint[];
  /** The part of them it opens with, where a few are far away. */
  start?: readonly GeoPoint[];
  /** The point the way home leads to, and how its button is named. */
  home?: GeoPoint | null;
  homeLabel?: string;
  /** Places the pins name; the picture does not name them again. */
  names: readonly string[];
  /** A picture of its own page: every drag moves it, and it has its tools. */
  whole?: boolean;
  menuActions?: () => MenuAction[];
  className?: string;
  /** A word about what the map leaves out, in its corner. */
  note?: ReactNode;
  /** Chrome that stays put while the map moves. */
  overlay?: ReactNode;
  children: ReactNode;
}

const Tools = ({ view, homeLabel }: { view: MapView; homeLabel?: string }) => (
  <ZoomControls actions={useZoomActions(view, homeLabel)} />
);

const useStageMenu = (
  view: MapView,
  homeLabel: string | undefined,
  menuActions: (() => MenuAction[]) | undefined
) => {
  const zoom = useZoomActions(view, homeLabel);
  return (event: MouseEvent<HTMLElement>) => {
    const { target } = event;
    if (
      menuActions &&
      !(target instanceof Element && target.closest(ITEM_OR_CONTROL))
    ) {
      openContextMenu([...menuActions(), ...zoom], event);
    }
  };
};

/**
 * A map persons and their ways stand on. The picture under them loads later
 * and may be missing (no network, maps switched off, no WebGL): persons and
 * lines are there from the first frame, on paper with the degrees of the
 * earth. Pins (`MapPin`) are ordinary elements, so a person on a map is the
 * same link as everywhere; lines (`MapInk`) share one canvas.
 */
export const MapStage = ({
  view,
  label,
  description,
  points,
  start,
  names,
  home = null,
  homeLabel,
  whole = false,
  menuActions,
  className = "",
  note,
  overlay,
  children,
}: MapStageProps) => {
  const box = useRef<HTMLDivElement>(null);
  const probe = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const host = useMemo(() => createHost(), []);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const scheme = useScheme();
  const reason = useNoTiles(failed);
  const tiles = reason === null;
  const onKeyDown = useViewKeys(view);
  const onContextMenu = useStageMenu(view, homeLabel, menuActions);

  useLayoutEffect(() => {
    view.setHome(home);
  }, [view, home]);
  useLayoutEffect(() => {
    view.frame(points, start);
  }, [view, points, start]);

  // The size first, then what stands on the map: a person is at their place
  // when the page looks for where they are (`useCarried`).
  useLayoutEffect((): (() => void) | undefined => {
    const node = box.current;
    if (!node) {
      return undefined;
    }
    if (!host.isConnected) {
      node.append(host);
    }
    const measure = () => {
      view.resize({ height: node.clientHeight, width: node.clientWidth });
      setReady(view.isReady());
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => {
      observer.disconnect();
    };
  }, [view, host]);

  useLayoutEffect(() => {
    let inks: Inks | null = null;
    view.setCanvas(canvas.current, () => {
      inks ??= probe.current ? readInks(probe.current) : NO_INKS;
      return inks;
    });
    view.refresh();
    return () => {
      view.setCanvas(null, () => NO_INKS);
    };
    // Another scheme has other colours, which are read again from the page.
    // oxlint-disable-next-line react/exhaustive-deps, react/exhaustive-effect-dependencies
  }, [view, ready, scheme]);

  useEffect(
    () => (tiles ? undefined : view.draw(drawGrid(view))),
    [view, tiles]
  );

  return (
    <MapStageRoot
      aria-description={description}
      aria-label={label}
      className={`relative isolate overflow-hidden ${className}`}
      data-whole={whole ? "" : undefined}
      onContextMenu={onContextMenu}
      onKeyDown={onKeyDown}
    >
      <span hidden ref={probe}>
        {Object.entries(INKS).map(([ink, color]) => (
          <span data-ink={ink} key={ink} style={{ color }} />
        ))}
      </span>
      <div className="absolute inset-0" ref={box}>
        {ready ? (
          <Suspense fallback={null}>
            <MapGround
              cooperative={!whole}
              credit={whole ? "bottom-left" : "bottom-right"}
              onFail={() => {
                setFailed(true);
              }}
              names={names}
              overlay={host}
              scheme={scheme}
              tiles={tiles}
              view={view}
            />
          </Suspense>
        ) : null}
      </div>
      {createPortal(
        <StageContext value={view}>
          <canvas
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 size-full"
            ref={canvas}
          />
          {ready ? children : null}
        </StageContext>,
        host
      )}
      {reason || note ? (
        <div className="urahn-map-notes">
          {note}
          {reason ? (
            <p>
              <MapPinOffIcon aria-hidden="true" />
              {reason}
            </p>
          ) : null}
        </div>
      ) : null}
      {overlay}
      {whole ? <Tools homeLabel={homeLabel} view={view} /> : null}
    </MapStageRoot>
  );
};
