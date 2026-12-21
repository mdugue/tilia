import { CORE, point } from "./rings";

/**
 * How the fans of the stems are laid on the sheet: pushed together like
 * stones (round, or filling an upright sheet), in rows like a sample sheet,
 * as one island for each colour, or along time by when their founder was
 * born. Everything in millimetres at scale 1, around (0, 0).
 */
export const ARRANGEMENTS = [
  "fill",
  "round",
  "rows",
  "islands",
  "time",
] as const;
export type Arrangement = (typeof ARRANGEMENTS)[number];

/** Steps of a fan's outline, around its middle. */
export const BINS = 72;

/** The steps of an outline between two angles, at least one. */
export const binsBetween = (from: number, to: number): number[] => {
  const full = 2 * Math.PI;
  const first = Math.floor((from / full) * BINS);
  const last = Math.max(first + 1, Math.ceil((to / full) * BINS));
  return Array.from(
    { length: last - first },
    (_, index) => (((first + index) % BINS) + BINS) % BINS
  );
};
/** Overlap two fans may have, and the raster that tests it. */
const OVERLAP = 6;
const CELL = 4;
/**
 * How far a fan's paper-coloured edge reaches past its fields (half the
 * stroke `SunFanArt` cuts it off with), and the room the raster keeps
 * besides, since it tests only the middle of each cell.
 */
const EDGE = 2;
const SLACK = CELL / 2;
/** How far a fan's band reaches past its inner part. */
const BAND = OVERLAP / 2 + EDGE + SLACK;
/** Marks on the raster: a fan's inner part, its names, its whole drawn shape. */
const TAKEN = 1;
const NAMED = 2;
const DRAWN = 4;
const TURNS = 8;
/** Width to height of the drawing on an upright sheet, less the title band. */
const SHEET = 0.75;
/** Width to height of the band of a time axis. */
const TIME_BAND = 2.5;
/** How far a fan is drawn toward the fans of its colour, from where it wants to be. */
const PULL = 0.8 / 1.8;

/** What a fan (or an island of fans) covers: how far it reaches in each direction. */
export interface Outline {
  profile: Float64Array;
  radius: number;
  persons: number;
  /**
   * How far its names reach in each direction (at least its middle disc):
   * where another fan may lie over this one, it stops short of them.
   * Without it the overlap is free of names' concern.
   */
  names?: Float64Array;
  /** The one way it may be turned, where it has a top; else any. */
  turn?: number;
}

/** Where an outline goes: its middle, and how far it is turned. */
export interface Spot {
  x: number;
  y: number;
  turn: number;
}

/**
 * How the search for a free place walks out from where an outline wants to
 * be: on circles (`corners` 2) or on rounded rectangles (more), stretched
 * by `across` and `down`.
 */
interface Walk {
  across: number;
  down: number;
  corners: number;
}

const ROUND: Walk = { across: 1, down: 1, corners: 2 };
const UPRIGHT: Walk = {
  across: Math.sqrt(SHEET),
  corners: 5,
  down: 1 / Math.sqrt(SHEET),
};
/** Along time a fan keeps its year and moves up or down. */
const ALONG_TIME: Walk = { across: 0.15, corners: 2, down: 1 };

/** A spot at the middle, not turned. */
export const AT_MIDDLE: Spot = Object.freeze({ turn: 0, x: 0, y: 0 });

/** The step of an outline that an angle falls in. */
const binOf = (angle: number): number => {
  const full = 2 * Math.PI;
  const turned = ((angle % full) + full) % full;
  return Math.floor((turned / full) * BINS) % BINS;
};

/** How far an outline reaches in its step `bin`. */
const reachAt = (outline: Outline, bin: number): number =>
  Math.max(outline.profile[bin % BINS] ?? 0, CORE);

/** An outline alone in the middle, turned as it must be. */
const alone = (outline: Outline): Spot => ({
  ...AT_MIDDLE,
  turn: outline.turn ?? 0,
});

/** Points on the edge of an outline placed at `spot`, three in each step. */
const edgeOf = (outline: Outline, spot: Spot): [number, number][] => {
  const points: [number, number][] = [];
  for (let bin = 0; bin < BINS; bin += 1) {
    const reach = reachAt(outline, bin);
    for (const part of [0, 0.5, 1]) {
      points.push(
        point(
          spot.x,
          spot.y,
          reach,
          spot.turn + ((bin + part) / BINS) * 2 * Math.PI
        )
      );
    }
  }
  return points;
};

/** The box around outlines placed at their spots. */
export const boxOf = (
  outlines: readonly Outline[],
  spots: readonly Spot[]
): { minX: number; minY: number; maxX: number; maxY: number } => {
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const [index, outline] of outlines.entries()) {
    const spot = spots[index];
    if (!spot) {
      continue;
    }
    for (const [x, y] of edgeOf(outline, spot)) {
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }
  return { maxX, maxY, minX, minY };
};

/**
 * Cells relative to an outline's middle cell, as steps on the raster
 * (`dy * size + dx`): a test adds one number to reach each.
 */
type Cells = Int32Array;

/**
 * The cells of an outline turned by `turn`: its inner part, which no other
 * fan's inner part may share; the band around it to its drawn edge, which
 * may lie over another fan but not over its names; and its names, which
 * nothing may lie over: those inside the inner part as deep as another
 * fan's band could reach, and those beyond it.
 */
interface Footprint {
  inner: Cells;
  /** Cells of the inner part near its edge that hold names: another fan's band could reach them. */
  innerNamed: Cells;
  band: Cells;
  names: Cells;
}

/** Steps on the raster, mixed so that a test meets a taken cell early. */
const mixed = (steps: readonly number[]): Cells => {
  const order = steps.map((_, index) => index);
  for (let index = order.length - 1; index > 0; index -= 1) {
    const other = (index * 7919) % (index + 1);
    const kept = order[index] ?? 0;
    order[index] = order[other] ?? 0;
    order[other] = kept;
  }
  const cells = new Int32Array(order.length);
  for (const [at, index] of order.entries()) {
    cells[at] = steps[index] ?? 0;
  }
  return cells;
};

/** How many cells an outline reaches from its middle, its drawn edge included. */
const reachOf = (outline: Outline): number =>
  Math.ceil((outline.radius + EDGE + SLACK) / CELL) + 1;

/**
 * How far each cell around a middle lies from it and in which direction,
 * out to `reach`: the same for every turn of an outline, and for every
 * outline as large.
 */
interface Around {
  reach: number;
  distances: Float64Array;
  angles: Float64Array;
}

let around: Around = {
  angles: new Float64Array(0),
  distances: new Float64Array(0),
  reach: -1,
};

const aroundOf = (reach: number): Around => {
  if (around.reach !== reach) {
    const side = 2 * reach + 1;
    const distances = new Float64Array(side * side);
    const angles = new Float64Array(side * side);
    for (let dy = -reach; dy <= reach; dy += 1) {
      for (let dx = -reach; dx <= reach; dx += 1) {
        const at = (dy + reach) * side + dx + reach;
        distances[at] = Math.hypot(dx, dy) * CELL;
        angles[at] = Math.atan2(dy, dx);
      }
    }
    around = { angles, distances, reach };
  }
  return around;
};

/** Where the inner part of a fan ends in a direction it reaches `outer` in. */
const innerEdgeOf = (outer: number): number =>
  Math.max(outer - OVERLAP / 2, CORE + 1);

const footprint = (outline: Outline, turn: number, size: number): Footprint => {
  const reach = reachOf(outline);
  const { angles, distances } = aroundOf(reach);
  const side = 2 * reach + 1;
  const inner: number[] = [];
  const innerNamed: number[] = [];
  const band: number[] = [];
  const names: number[] = [];
  for (let dy = -reach; dy <= reach; dy += 1) {
    for (let dx = -reach; dx <= reach; dx += 1) {
      const at = (dy + reach) * side + dx + reach;
      const distance = distances[at] ?? 0;
      const bin = binOf((angles[at] ?? 0) - turn);
      const outer = outline.profile[bin] ?? 0;
      const edge = innerEdgeOf(outer);
      const named = outline.names?.[bin] ?? 0;
      const isNamed = named > 0 && distance < named + SLACK;
      let into: number[] | null = null;
      if (distance < edge) {
        into = isNamed && distance > edge - BAND - CELL ? innerNamed : inner;
      } else if (isNamed) {
        into = names;
      } else if (distance < Math.max(outer, CORE) + EDGE + SLACK) {
        into = band;
      }
      into?.push(dy * size + dx);
    }
  }
  return {
    band: mixed(band),
    inner: mixed(inner),
    innerNamed: mixed(innerNamed),
    names: mixed(names),
  };
};

/**
 * The cells every turn of an outline covers with its inner part: those
 * nearer its middle than it reaches anywhere. A place where one of them is
 * taken holds no turn, which one test tells instead of one for each turn.
 */
const discOf = (outline: Outline, size: number): Cells => {
  const reach = reachOf(outline);
  const { distances } = aroundOf(reach);
  const side = 2 * reach + 1;
  let nearest = Number.POSITIVE_INFINITY;
  for (let bin = 0; bin < BINS; bin += 1) {
    nearest = Math.min(nearest, innerEdgeOf(outline.profile[bin] ?? 0));
  }
  const steps: number[] = [];
  for (let dy = -reach; dy <= reach; dy += 1) {
    for (let dx = -reach; dx <= reach; dx += 1) {
      if ((distances[(dy + reach) * side + dx + reach] ?? 0) < nearest) {
        steps.push(dy * size + dx);
      }
    }
  }
  return mixed(steps);
};

/** One thing to place, where it wants to be and which fans it joins. */
interface Stone {
  outline: Outline;
  /** Where it wants its middle, from the middle of the drawing. */
  wish?: readonly [number, number];
  /** Fans of the same pull are drawn together; `null` for none. */
  pull: number | null;
}

/** The offset of the step `step` of `steps` on the walk's `ring`. */
const stepOn = (
  walk: Walk,
  ring: number,
  step: number,
  steps: number
): [number, number] => {
  const angle = (step / steps) * 2 * Math.PI;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const bend = 2 / walk.corners;
  return [
    Math.round(ring * walk.across * Math.sign(cos) * Math.abs(cos) ** bend),
    Math.round(ring * walk.down * Math.sign(sin) * Math.abs(sin) ** bend),
  ];
};

/** Whether none of the cells around the raster's cell `at` carries one of the marks `against`. */
const meetsNone = (
  grid: Uint8Array,
  at: number,
  cells: Cells,
  against: number
): boolean => {
  // oxlint-disable-next-line typescript/prefer-for-of -- an index: `for…of` made this loop, most of a large poster's layout, twice as slow
  for (let index = 0; index < cells.length; index += 1) {
    // oxlint-disable-next-line no-bitwise -- marks on the raster are bits
    if ((grid[at + (cells[index] ?? 0)] ?? 0) & against) {
      return false;
    }
  }
  return true;
};

/**
 * Whether a fan fits at (cx, cy): its inner part clear of every other fan
 * and of their names, its band clear of their names, its own names clear
 * of everything drawn.
 */
const isFree = (grid: Uint8Array, at: number, cells: Footprint): boolean =>
  // oxlint-disable-next-line no-bitwise -- marks on the raster are bits
  meetsNone(grid, at, cells.inner, TAKEN | NAMED) &&
  // oxlint-disable-next-line no-bitwise -- marks on the raster are bits
  meetsNone(grid, at, cells.innerNamed, TAKEN | NAMED | DRAWN) &&
  meetsNone(grid, at, cells.names, DRAWN) &&
  meetsNone(grid, at, cells.band, NAMED);

/** Marks what a fan placed at the raster's cell `at` covers. */
const mark = (grid: Uint8Array, at: number, cells: Footprint) => {
  const marks: [Cells, number][] = [
    // oxlint-disable-next-line no-bitwise -- marks on the raster are bits
    [cells.inner, TAKEN | DRAWN],
    // oxlint-disable-next-line no-bitwise -- marks on the raster are bits
    [cells.innerNamed, TAKEN | NAMED | DRAWN],
    // oxlint-disable-next-line no-bitwise -- marks on the raster are bits
    [cells.names, NAMED | DRAWN],
    [cells.band, DRAWN],
  ];
  for (const [steps, bits] of marks) {
    for (const cell of steps) {
      // oxlint-disable-next-line no-bitwise -- marks on the raster are bits
      grid[at + cell] = (grid[at + cell] ?? 0) | bits;
    }
  }
};

interface Shape {
  cells: Footprint;
  turn: number;
}

/** An outline ready to be placed: its turns, and the cells they all share. */
interface Placing {
  shapes: readonly Shape[];
  disc: Cells;
}

/** The raster, and where an outline's middle may go on it. */
interface Room {
  grid: Uint8Array;
  size: number;
  holds: (cx: number, cy: number) => boolean;
}

/**
 * The offsets of the walk's rings, worked out once: thousands of fans walk
 * the same rings, and the cosines of every step took longer than the tests.
 * Interleaved: x, y, x, y.
 */
const ringsOf = new WeakMap<Walk, Int32Array[]>();

const ringOf = (walk: Walk, ring: number): Int32Array => {
  let rings = ringsOf.get(walk);
  if (!rings) {
    rings = [];
    ringsOf.set(walk, rings);
  }
  let offsets = rings[ring];
  if (!offsets) {
    const stretch = Math.max(walk.across, walk.down);
    const corners = walk.corners > 2 ? 1.3 : 1;
    const steps = Math.max(
      1,
      Math.round(2 * Math.PI * ring * stretch * corners)
    );
    offsets = new Int32Array(2 * steps);
    for (let step = 0; step < steps; step += 1) {
      const [dx, dy] = stepOn(walk, ring, step, steps);
      offsets[2 * step] = dx;
      offsets[2 * step + 1] = dy;
    }
    rings[ring] = offsets;
  }
  return offsets;
};

/** The first place on the walk out from `prefer` where one of the shapes fits. */
const search = (
  walk: Walk,
  limit: number,
  prefer: readonly [number, number],
  { shapes, disc }: Placing,
  room: Room
): (Shape & { cx: number; cy: number }) | null => {
  let reached = false;
  for (let ring = 0; ring < limit; ring += 1) {
    const offsets = ringOf(walk, ring);
    let inside = false;
    for (let step = 0; step < offsets.length; step += 2) {
      const cx = prefer[0] + (offsets[step] ?? 0);
      const cy = prefer[1] + (offsets[step + 1] ?? 0);
      const holds = room.holds(cx, cy);
      inside ||= holds;
      const at = cy * room.size + cx;
      // Every shape covers its own middle: a taken middle rules out all turns.
      if (
        !holds ||
        // oxlint-disable-next-line no-bitwise -- marks on the raster are bits
        (room.grid[at] ?? 0) & (TAKEN | NAMED)
      ) {
        continue;
      }
      // oxlint-disable-next-line no-bitwise -- marks on the raster are bits
      if (!meetsNone(room.grid, at, disc, TAKEN | NAMED)) {
        continue;
      }
      for (const shape of shapes) {
        if (isFree(room.grid, at, shape.cells)) {
          return { ...shape, cx, cy };
        }
      }
    }
    // Once the walk has been on the raster, a whole ring off it means
    // every further ring is off it too.
    if (inside) {
      reached = true;
    } else if (reached) {
      return null;
    }
  }
  return null;
};

/** The turns to try for an outline: its own, else `turns` all the way round. */
const turnsOf = (outline: Outline, turns: number): number[] =>
  outline.turn === undefined
    ? Array.from({ length: turns }, (_, step) => (step / turns) * 2 * Math.PI)
    : [outline.turn];

/**
 * Places outlines on a raster, the largest first, each as near where it
 * wants to be (and the stones of its pull) as it fits. A spot for each
 * stone, in the order given.
 */
const pack = (
  stones: readonly Stone[],
  walk: Walk,
  turns: number,
  onProgress?: (share: number) => void
): Spot[] => {
  let area = 0;
  let farthest = 0;
  for (const stone of stones) {
    area += (stone.outline.radius + CELL) ** 2 * 4;
    const [x, y] = stone.wish ?? [0, 0];
    farthest = Math.max(farthest, Math.abs(x), Math.abs(y));
  }
  const stretch = Math.max(walk.across, walk.down);
  const size =
    Math.ceil((Math.sqrt(area) * 1.6 * stretch + 2 * farthest) / CELL) + 20;
  const grid = new Uint8Array(size * size);
  const middle = Math.floor(size / 2);
  const sums = new Map<number, [number, number, number]>();
  const spots: Spot[] = stones.map(() => AT_MIDDLE);
  const order = stones
    .map((stone, index) => ({ index, stone }))
    .toSorted((a, b) => b.stone.outline.persons - a.stone.outline.persons);
  // Large outlines take longest to place: the share goes by their area.
  const total = stones.reduce(
    (sum, stone) => sum + stone.outline.radius ** 2,
    0
  );
  const limit = Math.ceil(size / Math.min(walk.across, walk.down));
  const shapesOf = new Map<string, Placing>();
  let done = 0;
  for (const { index, stone } of order) {
    const { outline } = stone;
    onProgress?.(total > 0 ? done / total : 0);
    done += outline.radius ** 2;
    // Many small fans have the same outline: their shapes are made once.
    const key = `${outline.profile.join(",")}/${outline.names?.join(",") ?? ""}/${outline.turn ?? ""}`;
    let placing = shapesOf.get(key);
    if (!placing) {
      placing = {
        shapes: turnsOf(outline, turns).map((turn) => ({
          cells: footprint(outline, turn, size),
          turn,
        })),
        disc: discOf(outline, size),
      };
      shapesOf.set(key, placing);
    }
    const sum = stone.pull === null ? undefined : sums.get(stone.pull);
    const [wishX, wishY] = stone.wish ?? [0, 0];
    const toward = (wish: number, axis: 0 | 1) => {
      const own = middle + wish / CELL;
      return Math.round(
        sum ? own + PULL * (sum[axis] / sum[2] / CELL - wish / CELL) : own
      );
    };
    const prefer = [toward(wishX, 0), toward(wishY, 1)] as const;
    const reach = reachOf(outline);
    const holds = (cx: number, cy: number): boolean =>
      cx - reach >= 0 &&
      cy - reach >= 0 &&
      cx + reach < size &&
      cy + reach < size;
    const room = { grid, holds, size };
    // Where the walk finds no room (a full column of a time axis), the
    // nearest free place in any direction.
    const found =
      search(walk, limit, prefer, placing, room) ??
      search(ROUND, 2 * size, prefer, placing, room);
    const spot = found ?? {
      cells: null,
      cx: middle,
      cy: middle,
      turn: outline.turn ?? 0,
    };
    if (spot.cells) {
      mark(grid, spot.cy * size + spot.cx, spot.cells);
    }
    const x = (spot.cx - middle) * CELL;
    const y = (spot.cy - middle) * CELL;
    spots[index] = { turn: spot.turn, x, y };
    if (stone.pull !== null) {
      const weight = outline.persons;
      const before = sums.get(stone.pull) ?? [0, 0, 0];
      sums.set(stone.pull, [
        before[0] + x * weight,
        before[1] + y * weight,
        before[2] + weight,
      ]);
    }
  }
  return spots;
};

/** Pushed together like stones, each near the fans of its colour. */
export const inHeap = (
  outlines: readonly Outline[],
  pulls: readonly (number | null)[],
  upright: boolean,
  onProgress?: (share: number) => void
): Spot[] =>
  pack(
    outlines.map((outline, index) => ({
      outline,
      pull: pulls[index] ?? null,
    })),
    upright ? UPRIGHT : ROUND,
    TURNS,
    onProgress
  );

const ROW_GAP = 4;

/**
 * In rows like a sample sheet, the largest first, each row about as wide
 * as an upright sheet wants and centred.
 */
export const inRows = (outlines: readonly Outline[]): Spot[] => {
  const items = outlines
    .map((outline, index) => {
      const box = boxOf([outline], [alone(outline)]);
      return {
        box,
        height: box.maxY - box.minY,
        index,
        radius: outline.radius,
        turn: outline.turn ?? 0,
        width: box.maxX - box.minX,
      };
    })
    // By how large a fan is drawn, so that a row holds fans of one size.
    .toSorted((a, b) => b.radius - a.radius);
  let area = 0;
  let widest = 0;
  for (const item of items) {
    area += (item.width + ROW_GAP) * (item.height + ROW_GAP);
    widest = Math.max(widest, item.width + ROW_GAP);
  }
  const width = Math.max(Math.sqrt(area * SHEET), widest);
  const rows: (typeof items)[] = [[]];
  let used = 0;
  for (const item of items) {
    const need = item.width + ROW_GAP;
    const row = rows.at(-1);
    if (row && row.length > 0 && used + need > width) {
      rows.push([item]);
      used = need;
    } else {
      row?.push(item);
      used += need;
    }
  }
  const spots: Spot[] = outlines.map(() => AT_MIDDLE);
  let top = 0;
  for (const row of rows) {
    let filled = 0;
    let height = 0;
    for (const item of row) {
      filled += item.width;
      height = Math.max(height, item.height);
    }
    // Each row is centred, its fans at the same distance.
    let left = (width - filled - ROW_GAP * (row.length - 1)) / 2;
    for (const { box, index, turn, width: wide, height: high } of row) {
      spots[index] = {
        turn,
        x: left - box.minX,
        y: top + (height - high) / 2 - box.minY,
      };
      left += wide + ROW_GAP;
    }
    top += height + ROW_GAP;
  }
  return spots;
};

const ISLAND_GAP = 18;
/** Room between an island and its name above it. */
const NAME_GAP = 3;

/** The name of an island, its height, and how wide and high it is drawn. */
export interface IslandName {
  name: string;
  size: number;
  width: number;
  height: number;
}

export interface Island {
  group: number;
  name: string;
  size: number;
  /** Where its name stands: the middle of the name's foot. */
  x: number;
  y: number;
}

/** The outline of points around (x, y). */
const outlineAround = (
  points: Iterable<readonly [number, number]>,
  x: number,
  y: number,
  persons: number
): Outline => {
  const profile = new Float64Array(BINS);
  for (const [px, py] of points) {
    const bin = binOf(Math.atan2(py - y, px - x));
    profile[bin] = Math.max(profile[bin] ?? 0, Math.hypot(px - x, py - y));
  }
  for (let bin = 0; bin < BINS; bin += 1) {
    profile[bin] = Math.max(profile[bin] ?? 0, CORE) + ISLAND_GAP / 2;
  }
  return { persons, profile, radius: Math.max(...profile) };
};

/** Points along the edge of a box, every few millimetres. */
const boxEdge = (
  left: number,
  top: number,
  width: number,
  height: number
): [number, number][] => {
  const step = 3;
  const points: [number, number][] = [];
  for (let x = left; x <= left + width; x += step) {
    points.push([x, top], [x, top + height]);
  }
  for (let y = top; y <= top + height; y += step) {
    points.push([left, y], [left + width, y]);
  }
  return points;
};

/**
 * One island for each colour: the fans of a colour pushed together round,
 * the islands then pushed together to fill an upright sheet, each with its
 * name above it.
 */
export const inIslands = (
  outlines: readonly Outline[],
  groups: readonly number[],
  nameOf: (group: number, width: number) => IslandName | null,
  onProgress?: (share: number) => void
): { spots: Spot[]; islands: Island[] } => {
  const members = new Map<number, number[]>();
  for (const [index, group] of groups.entries()) {
    const list = members.get(group) ?? [];
    list.push(index);
    members.set(group, list);
  }
  const everyone = outlines.reduce((sum, outline) => sum + outline.persons, 0);
  let done = 0;
  const parts = [...members].map(([group, indices]) => {
    const own = indices.flatMap((index) => outlines[index] ?? []);
    const persons = own.reduce((sum, outline) => sum + outline.persons, 0);
    const start = done;
    done += persons;
    const spots = pack(
      own.map((outline) => ({ outline, pull: null })),
      ROUND,
      TURNS,
      (share) => onProgress?.((0.8 * (start + share * persons)) / everyone)
    );
    const box = boxOf(own, spots);
    const x = (box.minX + box.maxX) / 2;
    const y = (box.minY + box.maxY) / 2;
    const name = nameOf(group, box.maxX - box.minX);
    const nameFoot = box.minY - NAME_GAP;
    const points = own.flatMap((outline, index) => {
      const spot = spots[index];
      return spot ? edgeOf(outline, spot) : [];
    });
    if (name) {
      points.push(
        ...boxEdge(
          x - name.width / 2,
          nameFoot - name.height,
          name.width,
          name.height
        )
      );
    }
    return {
      group,
      indices,
      name,
      nameFoot,
      outline: outlineAround(points, x, y, persons),
      spots,
      x,
      y,
    };
  });
  const places = pack(
    parts.map((part) => ({ outline: part.outline, pull: null })),
    UPRIGHT,
    1,
    (share) => onProgress?.(0.8 + 0.2 * share)
  );
  const spots: Spot[] = outlines.map(() => AT_MIDDLE);
  const islands: Island[] = [];
  for (const [number, part] of parts.entries()) {
    const place = places[number] ?? AT_MIDDLE;
    for (const [own, index] of part.indices.entries()) {
      const spot = part.spots[own] ?? AT_MIDDLE;
      spots[index] = {
        turn: spot.turn,
        x: place.x + spot.x - part.x,
        y: place.y + spot.y - part.y,
      };
    }
    if (part.name) {
      islands.push({
        group: part.group,
        name: part.name.name,
        size: part.name.size,
        x: place.x,
        y: place.y + part.nameFoot - part.y,
      });
    }
  }
  return { islands, spots };
};

/** Room between the last year and the fans without a year. */
const UNDATED_GAP = 60;

/** Where the years of a time axis stand, from the middle of the drawing. */
export interface TimeScale {
  /** The first year and where it stands. */
  first: number;
  last: number;
  start: number;
  perYear: number;
  /** Where the fans without a year stand, if any. */
  undated: number | null;
}

/**
 * Along time: each fan at the year its founder was born, from left to
 * right, moved up or down until it fits; fans without a year after the
 * last one.
 */
export const alongTime = (
  outlines: readonly Outline[],
  years: readonly (number | null)[],
  onProgress?: (share: number) => void
): { spots: Spot[]; scale: TimeScale | null } => {
  let first = Number.POSITIVE_INFINITY;
  let last = Number.NEGATIVE_INFINITY;
  let area = 0;
  for (const [index, outline] of outlines.entries()) {
    area += (2 * outline.radius + CELL) ** 2;
    const year = years[index];
    if (year !== null && year !== undefined) {
      first = Math.min(first, year);
      last = Math.max(last, year);
    }
  }
  // Without any year there is no time to lay the fans along.
  if (first > last) {
    return {
      scale: null,
      spots: inHeap(
        outlines,
        outlines.map(() => null),
        true,
        onProgress
      ),
    };
  }
  const width = Math.sqrt(area * TIME_BAND);
  const perYear = width / Math.max(last - first, 1);
  const start = -width / 2;
  const hasUndated = years.some((year) => year === null);
  const undated = hasUndated ? start + width + UNDATED_GAP : null;
  const spots = pack(
    outlines.map((outline, index) => {
      const year = years[index] ?? null;
      const x =
        year === null ? (undated ?? 0) : start + (year - first) * perYear;
      return { outline, pull: null, wish: [x, 0] as const };
    }),
    ALONG_TIME,
    TURNS,
    onProgress
  );
  return { scale: { first, last, perYear, start, undated }, spots };
};
