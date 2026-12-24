/*
 * Where a point of the earth stands on the screen. The map under a picture
 * comes late or not at all (offline, switched off), and persons and lines
 * stand on it either way, so the picture works its places out itself: the
 * projection every web map uses (Web Mercator), in the zoom steps of
 * MapLibre, whose camera follows this one and leads it.
 */

export interface GeoPoint {
  lat: number;
  lng: number;
}

/** A point on the screen, in pixels from the corner of the picture. */
export interface ScreenPoint {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

/** The middle of the view in world units (0 to 1), and how close it is. */
export interface Camera {
  x: number;
  y: number;
  zoom: number;
}

/** Pixels the whole world takes at zoom 0. */
const WORLD = 512;
const HALF_TURN = 180;
const FULL_TURN = 360;
/** Beyond this the projection runs away to infinity. */
const MAX_LAT = 85;

export const MIN_ZOOM = 0.5;
export const MAX_ZOOM = 15;
/** One place alone: its surroundings can be told. */
const SINGLE_ZOOM = 9;

/** Middle Europe, where nothing says otherwise. */
const NOWHERE: GeoPoint = { lat: 50, lng: 10 };
const NOWHERE_ZOOM = 3;

export const toWorld = ({ lat, lng }: GeoPoint): ScreenPoint => {
  const held = Math.max(-MAX_LAT, Math.min(MAX_LAT, lat));
  const sine = Math.sin((held * Math.PI) / HALF_TURN);
  return {
    x: (lng + HALF_TURN) / FULL_TURN,
    y: 0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI),
  };
};

export const toGeo = ({ x, y }: ScreenPoint): GeoPoint => ({
  lat: (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * HALF_TURN) / Math.PI,
  lng: x * FULL_TURN - HALF_TURN,
});

/** Pixels the world takes at a zoom. */
export const worldSize = (zoom: number): number => WORLD * 2 ** zoom;

export const project = (
  camera: Camera,
  size: Size,
  point: GeoPoint
): ScreenPoint => {
  const world = toWorld(point);
  const scale = worldSize(camera.zoom);
  return {
    x: (world.x - camera.x) * scale + size.width / 2,
    y: (world.y - camera.y) * scale + size.height / 2,
  };
};

const holdZoom = (zoom: number, max = MAX_ZOOM): number =>
  Math.max(MIN_ZOOM, Math.min(max, zoom));

export interface FrameOptions {
  /** Room left around the points, in pixels. */
  padding: number;
  /** Closer than this a frame never goes. */
  maxZoom?: number;
}

/** The camera that shows all the points. */
export const frameOn = (
  points: readonly GeoPoint[],
  size: Size,
  { padding, maxZoom = SINGLE_ZOOM }: FrameOptions
): Camera => {
  const [first] = points;
  if (!first) {
    return { ...toWorld(NOWHERE), zoom: NOWHERE_ZOOM };
  }
  const start = toWorld(first);
  let [left, right, top, bottom] = [start.x, start.x, start.y, start.y];
  for (const point of points) {
    const { x, y } = toWorld(point);
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  // A small picture keeps at least half of itself for the points.
  const room = (whole: number) => Math.max(whole / 2, whole - 2 * padding);
  const zoom = Math.min(
    Math.log2(room(size.width) / (WORLD * Math.max(right - left, 1e-9))),
    Math.log2(room(size.height) / (WORLD * Math.max(bottom - top, 1e-9)))
  );
  return {
    x: (left + right) / 2,
    y: (top + bottom) / 2,
    zoom: holdZoom(zoom, maxZoom),
  };
};

/** The camera zoomed by some steps, with one point of the screen held. */
export const zoomedAt = (
  camera: Camera,
  size: Size,
  steps: number,
  held?: ScreenPoint
): Camera => {
  const at = held ?? { x: size.width / 2, y: size.height / 2 };
  const zoom = holdZoom(camera.zoom + steps);
  const before = worldSize(camera.zoom);
  const after = worldSize(zoom);
  const dx = at.x - size.width / 2;
  const dy = at.y - size.height / 2;
  return {
    x: camera.x + dx / before - dx / after,
    y: camera.y + dy / before - dy / after,
    zoom,
  };
};

/** Two zooms nearer than this are one: the way between them is straight. */
const SAME_ZOOM = 0.01;

/**
 * A camera on its way: the zoom changes evenly and the view closes in on
 * one fixed point, so nothing swings out sideways.
 */
export const cameraBetween = (
  from: Camera,
  to: Camera,
  progress: number
): Camera => {
  const zoom = from.zoom + (to.zoom - from.zoom) * progress;
  const wide = 2 ** -from.zoom;
  const near = 2 ** -to.zoom;
  const share =
    Math.abs(from.zoom - to.zoom) < SAME_ZOOM
      ? progress
      : (2 ** -zoom - wide) / (near - wide);
  return {
    x: from.x + (to.x - from.x) * share,
    y: from.y + (to.y - from.y) * share,
    zoom,
  };
};

/** How far an arc leans out from the straight line, as a share of it. */
const ARC_BEND = 0.2;

/** Three points that draw an arc on the screen: a quadratic curve. */
export type Arc = readonly [ScreenPoint, ScreenPoint, ScreenPoint];

/**
 * A gentle arc between two points. It always leans to the same side of its
 * direction, so the way there and the way back are two lines.
 */
export const arcBetween = (from: ScreenPoint, to: ScreenPoint): Arc => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  return [
    from,
    {
      x: (from.x + to.x) / 2 + dy * ARC_BEND,
      y: (from.y + to.y) / 2 - dx * ARC_BEND,
    },
    to,
  ];
};

const mixed = (a: ScreenPoint, b: ScreenPoint, t: number): ScreenPoint => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});

export const pointOnArc = ([from, bend, to]: Arc, t: number): ScreenPoint =>
  mixed(mixed(from, bend, t), mixed(bend, to, t), t);

/** The first part of an arc, for one that is still being drawn. */
export const arcUntil = (arc: Arc, t: number): Arc => {
  const [from, bend] = arc;
  return [from, mixed(from, bend, t), pointOnArc(arc, t)];
};

const EARTH_KM = 6371;

/** The way between two points of the earth, in kilometres. */
export const kilometres = (from: GeoPoint, to: GeoPoint): number => {
  const radians = Math.PI / HALF_TURN;
  const dLat = (to.lat - from.lat) * radians;
  const dLng = (to.lng - from.lng) * radians;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(from.lat * radians) *
      Math.cos(to.lat * radians) *
      Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(a)));
};
