import type { Panels } from "./paper";

/*
 * A folded plan opened step by step, for the preview: where each panel
 * stands in space. Folded as the steps say, rows first and then columns,
 * each in a zigzag, so it opens the other way round: pulled apart into a
 * strip, folded up into the whole sheet, then turned over.
 */

const UNFOLD_STOPS = ["closed", "strip", "open", "back"] as const;
type UnfoldStop = (typeof UNFOLD_STOPS)[number];

/** The stops of a plan: one row of panels is open once it is pulled apart. */
export const stopsOf = (panels: Panels): readonly UnfoldStop[] =>
  panels.rows === 1
    ? UNFOLD_STOPS.filter((stop) => stop !== "strip")
    : UNFOLD_STOPS;

/** How far the plan is pulled apart, folded up and turned, each 0 to 1. */
interface Pose {
  apart: number;
  up: number;
  turned: number;
}

const POSES: Record<UnfoldStop, Pose> = {
  back: { apart: 1, turned: 1, up: 1 },
  closed: { apart: 0, turned: 0, up: 0 },
  open: { apart: 1, turned: 0, up: 1 },
  strip: { apart: 1, turned: 0, up: 0 },
};

/** The pose at `at`, counted in stops: 0.5 is halfway to the second one. */
const poseAt = (stops: readonly UnfoldStop[], at: number): Pose => {
  const last = stops.length - 1;
  const place = Math.min(last, Math.max(0, at));
  const from = POSES[stops[Math.floor(place)] ?? "closed"];
  const to = POSES[stops[Math.min(last, Math.floor(place) + 1)] ?? "back"];
  const share = place - Math.floor(place);
  const between = (key: keyof Pose): number =>
    from[key] + (to[key] - from[key]) * share;
  return {
    apart: between("apart"),
    turned: between("turned"),
    up: between("up"),
  };
};

type Vector = readonly [number, number, number];

const DEGREE = Math.PI / 180;
/** Paper has a thickness: folded panels keep a little open. */
const PACKED_COLUMNS = 88.6 * DEGREE;
const PACKED_ROWS = 178.8 * DEGREE;
/** A plan in the hand is looked at a little from above. */
const PITCH = 9 * DEGREE;
/** While it is folded up or turned, it is seen a little from the side. */
const LEAN = 14 * DEGREE;

const sum = (a: Vector, b: Vector, by: number): Vector => [
  a[0] + b[0] * by,
  a[1] + b[1] * by,
  a[2] + b[2] * by,
];
const negated = ([x, y, z]: Vector): Vector => [-x, -y, -z];

/** One side of a panel in space: its corner and its axes, in mm. */
export interface UnfoldFace {
  column: number;
  row: number;
  back: boolean;
  corner: Vector;
  across: Vector;
  down: Vector;
  /** Out of the paper; towards the viewer where it is positive in depth. */
  out: Vector;
}

export interface UnfoldScene {
  faces: UnfoldFace[];
  /** The middle of what is seen, and how much room it takes. */
  middle: Vector;
  width: number;
  height: number;
}

/** The column of a panel on its side's drawing: the back is read from its other end. */
export const columnOn = (
  { columns }: Panels,
  { back, column }: { back: boolean; column: number }
): number => (back ? columns - 1 - column : column);

interface RowFace {
  corner: Vector;
  down: Vector;
  out: Vector;
}

/** The panels of one column, the lowest first: a zigzag that ends with the top one, whose back is the cover. */
const columnFaces = (
  foot: Vector,
  out: Vector,
  rows: number,
  high: number,
  fold: number
): RowFace[] => {
  const faces: RowFace[] = [];
  let base = foot;
  for (let step = 0; step < rows; step += 1) {
    const angle = (rows - step) % 2 === 1 ? 0 : fold;
    const down: Vector = [
      out[0] * Math.sin(angle),
      Math.cos(angle),
      out[2] * Math.sin(angle),
    ];
    const corner = sum(base, down, -high);
    faces.push({
      corner,
      down,
      out: [
        out[0] * Math.cos(angle),
        -Math.sin(angle),
        out[2] * Math.cos(angle),
      ],
    });
    base = corner;
  }
  return faces;
};

/** Rounds in which the size settles: nearer edges grow with the whole. */
const FIT_ROUNDS = 4;

/**
 * How large `scene` is drawn so it stays inside `room`, seen from `distance`
 * away: what comes towards the viewer looks larger than it is.
 */
export const scaleIn = (
  { faces, height, middle, width }: UnfoldScene,
  panel: { width: number; height: number },
  room: { width: number; height: number },
  distance: number
): number => {
  const points = faces.flatMap(({ across, corner, down }) => {
    const end = sum(corner, across, panel.width);
    return [
      corner,
      end,
      sum(corner, down, panel.height),
      sum(end, down, panel.height),
    ].map((point) => sum(point, middle, -1));
  });
  let scale = Math.min(room.width / width, room.height / height);
  for (let round = 0; round < FIT_ROUNDS; round += 1) {
    let over = 0;
    for (const [x, y, z] of points) {
      const nearer = distance / Math.max(distance / 4, distance - z * scale);
      over = Math.max(
        over,
        (2 * Math.abs(x) * scale * nearer) / room.width,
        (2 * Math.abs(y) * scale * nearer) / room.height
      );
    }
    scale /= Math.max(over, Number.EPSILON);
  }
  return scale;
};

/** A plan of `panels` on a sheet of `width` × `height` mm, opened as far as `at`. */
export const unfoldedAt = (
  panels: Panels,
  { width, height }: { width: number; height: number },
  at: number
): UnfoldScene => {
  const { columns, rows } = panels;
  const { apart, up, turned } = poseAt(stopsOf(panels), at);
  const wide = width / columns;
  const high = height / rows;
  const zigzag = PACKED_COLUMNS * (1 - apart);
  const fold = PACKED_ROWS * (1 - up);
  const moving = Math.sin(Math.PI * (up % 1)) - Math.sin(Math.PI * turned) / 2;
  // Closed, it is seen from the left end, where the cover lies.
  const yaw = (Math.PI / 2) * (1 - apart) + Math.PI * turned - LEAN * moving;
  // At rest the strip lies flat like the open sheet, so its letters are crisp;
  // it leans back only while its rows unfold.
  const pitch = -PITCH * Math.max(1 - apart, Math.sin(Math.PI * up));
  const seen = ([x, y, z]: Vector): Vector => {
    const side = x * Math.cos(yaw) + z * Math.sin(yaw);
    const depth = z * Math.cos(yaw) - x * Math.sin(yaw);
    return [
      side,
      y * Math.cos(pitch) - depth * Math.sin(pitch),
      y * Math.sin(pitch) + depth * Math.cos(pitch),
    ];
  };
  const faces: UnfoldFace[] = [];
  const low = [Infinity, Infinity, Infinity] as [number, number, number];
  const top = [-Infinity, -Infinity, -Infinity] as [number, number, number];
  let foot: Vector = [0, 0, 0];
  for (let column = 0; column < columns; column += 1) {
    // The first column turns its back outwards: the cover is on it.
    const way = column % 2 === 0 ? -1 : 1;
    const across: Vector = [Math.cos(zigzag), 0, way * Math.sin(zigzag)];
    const out: Vector = [-way * Math.sin(zigzag), 0, Math.cos(zigzag)];
    for (const [step, face] of columnFaces(
      foot,
      out,
      rows,
      high,
      fold
    ).entries()) {
      const end = sum(face.corner, across, wide);
      for (const point of [face.corner, end]) {
        for (const edge of [point, sum(point, face.down, high)]) {
          for (const [axis, value] of seen(edge).entries()) {
            low[axis] = Math.min(low[axis] ?? value, value);
            top[axis] = Math.max(top[axis] ?? value, value);
          }
        }
      }
      const shared = { column, down: seen(face.down), row: rows - 1 - step };
      const outwards = seen(face.out);
      const sideways = seen(across);
      faces.push(
        {
          ...shared,
          across: sideways,
          back: false,
          corner: seen(face.corner),
          out: outwards,
        },
        {
          ...shared,
          across: negated(sideways),
          back: true,
          corner: seen(end),
          out: negated(outwards),
        }
      );
    }
    foot = sum(foot, across, wide);
  }
  return {
    faces,
    height: top[1] - low[1],
    middle: [
      (low[0] + top[0]) / 2,
      (low[1] + top[1]) / 2,
      (low[2] + top[2]) / 2,
    ],
    width: top[0] - low[0],
  };
};

/** A part of a side of the sheet, in mm. */
export interface SidePart {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** What is seen of one side, and how much larger than at depth 0 at most. */
interface SeenSide extends SidePart {
  nearer: number;
}

interface SeenSides {
  front: SeenSide | null;
  back: SeenSide | null;
}

/** Looks sent through the view, across and down, to find what is in sight. */
const LOOKS = 24;

const dot = (a: Vector, b: Vector): number =>
  a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** A face turned to the eye, and the way from the eye to its corner. */
interface Turned {
  face: UnfoldFace;
  from: Vector;
  off: number;
}

/** Where a look meets a face: how far away, and where on the panel in mm. */
const meets = (
  { face, from, off }: Turned,
  ray: Vector,
  panel: { width: number; height: number },
  scale: number
): { away: number; across: number; down: number } | null => {
  const away = off / dot(ray, face.out);
  const at = sum(negated(from), ray, away);
  const across = dot(at, face.across) / scale;
  const down = dot(at, face.down) / scale;
  const within =
    away > 0 &&
    across >= 0 &&
    across <= panel.width &&
    down >= 0 &&
    down <= panel.height;
  return within ? { across, away, down } : null;
};

/** `side` with the place `left`, `top` and `around` mm around it. */
const grown = (
  side: SeenSide | null,
  { left, top }: { left: number; top: number },
  around: number,
  nearer: number
): SeenSide => ({
  bottom: Math.max(side?.bottom ?? 0, top + around),
  left: Math.min(side?.left ?? Infinity, left - around),
  nearer: Math.max(side?.nearer ?? 0, nearer),
  right: Math.max(side?.right ?? 0, left + around),
  top: Math.min(side?.top ?? Infinity, top - around),
});

/**
 * Which part of the front and of the back is in sight, for painting just
 * that: `view` is a box around the middle of the plan, in pixels, which is
 * drawn at `scale` pixels a millimetre and seen from `distance` away. A
 * panel under another one is not in sight.
 */
export const seenOf = (
  { faces, middle }: UnfoldScene,
  panels: Panels,
  panel: { width: number; height: number },
  scale: number,
  distance: number,
  view: SidePart
): SeenSides => {
  const seen: SeenSides = { back: null, front: null };
  const turned = faces
    .map((face): Turned => {
      const [x, y, z] = sum(face.corner, middle, -1);
      const from: Vector = [x * scale, y * scale, z * scale - distance];
      return { face, from, off: dot(from, face.out) };
    })
    .filter(({ off }) => off < 0);
  const stepX = (view.right - view.left) / LOOKS;
  const stepY = (view.bottom - view.top) / LOOKS;
  // What lies between two looks belongs to the part as well.
  const around = Math.max(stepX, stepY) / scale;
  for (let look = 0; look < LOOKS * LOOKS; look += 1) {
    const ray: Vector = [
      view.left + ((look % LOOKS) + 0.5) * stepX,
      view.top + (Math.floor(look / LOOKS) + 0.5) * stepY,
      -distance,
    ];
    let nearest = Infinity;
    let hit: { face: UnfoldFace; left: number; top: number } | null = null;
    for (const one of turned) {
      const met = meets(one, ray, panel, scale);
      if (met && met.away < nearest) {
        nearest = met.away;
        hit = {
          face: one.face,
          left: columnOn(panels, one.face) * panel.width + met.across,
          top: one.face.row * panel.height + met.down,
        };
      }
    }
    if (hit) {
      const side = hit.face.back ? "back" : "front";
      seen[side] = grown(seen[side], hit, around, 1 / nearest);
    }
  }
  return seen;
};
