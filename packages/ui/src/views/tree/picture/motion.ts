import type { CanvasRect } from "@ui-sdk/core";

import { rectAround } from "../../../components/canvas/placement";
import { boxDetailAt, PERSON_BOX } from "../../family/person-size";
import type { ArcShape } from "../../fan/scene/shape";
import type { Move, Point } from "../glide";
import { mix } from "../glide";
import { AS_IS } from "./outline";
import type { Seen } from "./outline";
import { standsInCrowd } from "./stands";
import type { Stand } from "./stands";
import { isPerson, personKey, rectOf } from "./types";
import type { Part, TreeLine, TreePicture } from "./types";

/*
 * How one picture becomes the next (ADR 013, ADR 021), whatever arrangement
 * the two are: who is in both goes from where they stood to where they stand,
 * the lines stay with the persons they join, and what is new appears as they
 * arrive. Only numbers here; `use-motion.ts` runs it.
 */

/** Where everything stands in a picture, by its key. */
export const standsOf = (
  picture: TreePicture,
  /** The zoom it is seen at: from afar everybody is a dot. */
  zoom: number
): Map<string, Stand> => {
  if (picture.crowd) {
    return standsInCrowd(picture.crowd, zoom);
  }
  return new Map(
    picture.parts.map((part) => [
      part.key,
      {
        arc: isPerson(part) ? part.bent?.shape : undefined,
        dot:
          boxDetailAt(part.scale * zoom * PERSON_BOX.width) === "field" ||
          undefined,
        height: part.height,
        scale: part.scale,
        seen: AS_IS,
        width: part.width,
        x: part.x,
        y: part.y,
      },
    ])
  );
};

/**
 * Another person, another arrangement or its empty places: a new picture.
 * Everybody stays everybody, whoever is chosen among them.
 */
export const isRebuilt = (before: TreePicture, now: TreePicture): boolean =>
  !(before.kind === "all" && now.kind === "all") &&
  (before.kind !== now.kind ||
    before.rootId !== now.rootId ||
    before.editing !== now.editing);

const seenPoint = ({ x, y }: Point, { dx, dy, k }: Seen): Point => ({
  x: x * k + dx,
  y: y * k + dy,
});

/** A place of the old picture in the units of the new one. */
const seenFrom = (stand: Stand, seen: Seen): Stand => ({
  ...stand,
  ...seenPoint(stand, seen),
  scale: stand.scale * seen.k,
  seen: {
    dx: stand.seen.dx * seen.k + seen.dx,
    dy: stand.seen.dy * seen.k + seen.dy,
    k: stand.seen.k * seen.k,
  },
});

/** The same window on two pictures: where the old one lies in the new. */
export const seenThrough = (
  before: Point & { zoom: number },
  now: Point & { zoom: number }
): Seen => ({
  dx: (before.x - now.x) / now.zoom,
  dy: (before.y - now.y) / now.zoom,
  k: before.zoom / now.zoom,
});

const STRAIGHT = 2;
const ONE_STEP = 4;

/** A straight route as a stepped one whose step has no width. */
const withStep = (
  [start, end]: readonly Point[],
  like: readonly Point[]
): Point[] | null => {
  const [first, bend, , last] = like;
  if (!(start && end && first && bend && last)) {
    return null;
  }
  const span = last.y - first.y;
  const share = span === 0 ? 1 / 2 : (bend.y - first.y) / span;
  const y = start.y + (end.y - start.y) * share;
  return [start, { x: start.x, y }, { x: end.x, y }, end];
};

/**
 * Two routes of one line with the same number of points, so each point can
 * glide to its counterpart; `null` when their shapes differ too much.
 */
export const alignRoutes = (
  from: readonly Point[],
  to: readonly Point[]
): Move<Point[]> | null => {
  if (from.length === to.length) {
    return { from: [...from], to: [...to] };
  }
  if (from.length === STRAIGHT && to.length === ONE_STEP) {
    const stepped = withStep(from, to);
    return stepped && { from: stepped, to: [...to] };
  }
  if (from.length === ONE_STEP && to.length === STRAIGHT) {
    const stepped = withStep(to, from);
    return stepped && { from: [...from], to: stepped };
  }
  return null;
};

/** Where a point fixed to somebody was when they stood elsewhere. */
const heldBy = (point: Point, { from, to }: Move<Stand>): Point => {
  const ratio = from.scale / to.scale;
  return {
    x: from.x + (point.x - to.x) * ratio,
    y: from.y + (point.y - to.y) * ratio,
  };
};

/**
 * Where a line begins that the old picture did not have, between two persons
 * who were in it: each end is at its person, the bends in between.
 */
export const tethered = (
  points: readonly Point[],
  start: Move<Stand>,
  end: Move<Stand>
): Point[] => {
  const lengths = [0];
  for (const [index, point] of points.slice(1).entries()) {
    const last = points[index] ?? point;
    lengths.push(
      (lengths[index] ?? 0) + Math.hypot(point.x - last.x, point.y - last.y)
    );
  }
  const whole = lengths.at(-1) ?? 0;
  return points.map((point, index) => {
    const share = whole === 0 ? 0 : (lengths[index] ?? 0) / whole;
    const near = heldBy(point, start);
    const far = heldBy(point, end);
    return { x: mix(near.x, far.x, share), y: mix(near.y, far.y, share) };
  });
};

/** What a motion does, by the keys of the parts and the ids of the lines. */
export interface PictureMotion {
  parts: Map<string, Move<Stand>>;
  lines: Map<string, Move<Point[]>>;
  /** What is new: it appears as the rest arrives. */
  entering: Set<string>;
}

/** The same card at another place at most: nothing of it is bent anew. */
export const sameArc = (from?: ArcShape, to?: ArcShape): boolean =>
  from === to ||
  (from?.startAngle === to?.startAngle &&
    from?.endAngle === to?.endAngle &&
    from?.innerRadius === to?.innerRadius &&
    from?.outerRadius === to?.outerRadius);

/** Whether somebody comes from elsewhere, or looks another way there. */
const moves = ({ from, to }: Move<Stand>): boolean =>
  from.x !== to.x ||
  from.y !== to.y ||
  from.scale !== to.scale ||
  from.width !== to.width ||
  from.face !== to.face ||
  !sameArc(from.arc, to.arc);

/** Something new that goes along with those it belongs to. */
const riding = (
  to: Stand,
  others: readonly (Move<Stand> | undefined)[]
): Move<Stand> | null => {
  const known = others.flatMap((move) => move ?? []);
  if (known.length === 0) {
    return null;
  }
  const from = { ...to, scale: 0, x: 0, y: 0 };
  for (const move of known) {
    const at = heldBy(to, move);
    from.x += at.x / known.length;
    from.y += at.y / known.length;
    from.scale += (to.scale * move.from.scale) / move.to.scale / known.length;
  }
  return { from, to };
};

/** The picture before: its lines, and where everybody stood on screen. */
export interface Left {
  /** Everybody was shown, with other lines between them. */
  crowded?: boolean;
  lines: readonly TreeLine[];
  stands: ReadonlyMap<string, Stand>;
}

/** Whoever both pictures show, from where they stood to where they stand. */
const followed = (
  before: Left,
  after: TreePicture,
  stands: ReadonlyMap<string, Stand>,
  seen: Seen
): Map<string, Move<Stand>> => {
  // Of a crowd only those are followed who were shown before as persons.
  const keys = after.crowd
    ? before.stands.keys()
    : after.parts.map(({ key }) => key);
  const known = new Map<string, Move<Stand>>();
  for (const key of keys) {
    const to = stands.get(key);
    const from = before.stands.get(key);
    if (to && from) {
      known.set(key, { from: seenFrom(from, seen), to });
    }
  }
  return known;
};

/** The way of a line, and whether it is a new one. */
const lineMove = (
  { from, id, points, to }: TreeLine,
  oldLines: ReadonlyMap<string, Point[]>,
  known: ReadonlyMap<string, Move<Stand>>,
  before: Left
): { isNew: boolean; move: Move<Point[]> | null } => {
  const old = oldLines.get(id);
  const aligned = old ? alignRoutes(old, points) : null;
  if (aligned) {
    return { isNew: false, move: aligned };
  }
  const start = known.get(from);
  const end = known.get(to);
  return start && end
    ? {
        // Between dots nobody saw a line: it comes with the persons.
        isNew: before.crowded === true,
        move: { from: tethered(points, start, end), to: points },
      }
    : { isNew: true, move: null };
};

const isStill = ({ from, to }: Move<Point[]>): boolean =>
  from.every(
    (point, index) => point.x === to[index]?.x && point.y === to[index]?.y
  );

export const planMotion = (
  before: Left,
  after: TreePicture,
  stands: ReadonlyMap<string, Stand>,
  seen: Seen
): PictureMotion => {
  const entering = new Set<string>();
  const known = followed(before, after, stands, seen);
  for (const part of after.crowd ? [] : after.parts) {
    const to = stands.get(part.key);
    if (to && !known.has(part.key)) {
      entering.add(part.key);
      const rides = part.kind === "other" ? (part.rides ?? []) : [];
      const move = riding(
        to,
        rides.map((key) => known.get(key))
      );
      if (move) {
        known.set(part.key, move);
      }
    }
  }
  const oldLines = new Map(
    before.lines.map((line) => [
      line.id,
      line.points.map((point) => seenPoint(point, seen)),
    ])
  );
  const lines = new Map<string, Move<Point[]>>();
  for (const line of after.lines) {
    const { isNew, move } = lineMove(line, oldLines, known, before);
    if (isNew) {
      entering.add(line.id);
    }
    if (move && !isStill(move)) {
      lines.set(line.id, move);
    }
  }
  const parts = new Map([...known].filter(([, move]) => moves(move)));
  return { entering, lines, parts };
};

/** How much moves or appears; 0 when nothing would be seen. */
export const sizeOf = ({ entering, lines, parts }: PictureMotion): number =>
  parts.size + lines.size + entering.size;

const mixArc = (from: ArcShape, to: ArcShape, progress: number): ArcShape => ({
  endAngle: mix(from.endAngle, to.endAngle, progress),
  innerRadius: mix(from.innerRadius, to.innerRadius, progress),
  outerRadius: mix(from.outerRadius, to.outerRadius, progress),
  scale: mix(from.scale, to.scale, progress),
  startAngle: mix(from.startAngle, to.startAngle, progress),
});

/** Somebody on their way; from box to bent card they are neither. */
export const mixStand = (
  { from, to }: Move<Stand>,
  progress: number
): Stand => ({
  arc: from.arc && to.arc ? mixArc(from.arc, to.arc, progress) : undefined,
  height: mix(from.height, to.height, progress),
  scale: mix(from.scale, to.scale, progress),
  seen: {
    dx: mix(from.seen.dx, to.seen.dx, progress),
    dy: mix(from.seen.dy, to.seen.dy, progress),
    k: mix(from.seen.k, to.seen.k, progress),
  },
  width: mix(from.width, to.width, progress),
  x: mix(from.x, to.x, progress),
  y: mix(from.y, to.y, progress),
});

/** Everything there is in a picture, by its key or id. */
const keysOf = ({ crowd, lines, parts }: TreePicture): string[] => [
  ...(crowd
    ? crowd.dots.map(({ personId }) => personKey(personId))
    : parts.map(({ key }) => key)),
  ...lines.map(({ id }) => id),
];

/** The keys and ids `next` no longer has; `null` when there are none. */
export const goneFrom = (
  shown: TreePicture,
  next: TreePicture
): ReadonlySet<string> | null => {
  if (shown.crowd && next.crowd) {
    return null;
  }
  const kept = new Set(keysOf(next));
  const gone = keysOf(shown).filter((key) => !kept.has(key));
  return gone.length > 0 ? new Set(gone) : null;
};

/**
 * The box around what is new and the part it hangs on, with what stands
 * beside a new one: the empty place where the next is added.
 */
export const reachOf = (
  parts: readonly Part[],
  entering: ReadonlySet<string>,
  anchor: Part
): CanvasRect => {
  const around = parts.filter(
    (part) =>
      entering.has(part.key) ||
      (part.kind === "other" && part.rides?.some((key) => entering.has(key)))
  );
  const own = rectOf(anchor);
  return rectAround([own, ...around.map((part) => rectOf(part))]) ?? own;
};
