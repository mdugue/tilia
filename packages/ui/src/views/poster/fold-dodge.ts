import { CREASE_ROOM, namesOnCreases, TEXT_INSET } from "./fold";
import type { FoldFit, TextMeasure } from "./fold";
import {
  BOX_PAD,
  boxName,
  BOX_WIDTH,
  NAME_LEADING,
  NAME_ROOM,
  NOTE_SIZE,
  PARTNER_SIZE,
  PORTRAIT_SIZE,
  ROW_FONT,
  ROW_SPACING,
  YEARS_SIZE,
} from "./layout";
import type { PosterBox, PosterLayout } from "./layout";
import { NAME_SIZE } from "./paper";
import { drawingHeight, frameOf } from "./register";

/*
 * On a sheet to fold no name lies on a crease: first the texts of a box
 * move into the part of it beside the crease, on two lines where one is too
 * wide; where that is not enough, the box steps aside and pushes its
 * neighbours a little closer together. The lines to it go along.
 */

type Axis = "x" | "y";

/** Boxes pushed together keep this much room between them, in the drawing's mm. */
const LEAST_GAP = 1;
/** Boxes are tried this far from their place, in steps of this. */
const STEP = 1;
const FARTHEST = 44;
/** One box moves no more than this many others. */
const MOST_PUSHED = 14;
/** Larger trees are unreadable on any sheet, so they are left as they are. */
const MOST_BOXES = 1500;
/** A point this close to a box is the end of a line to it. */
const AT_BOX = 0.6;
/** A finely bent line follows its box over this length, not as a whole. */
const FOLLOWS = 20;
/** A line with more points than an elbow has is a curve. */
const ELBOW_POINTS = 6;

/** Creases along one axis, in the drawing's own mm. */
const creasesOf = (
  count: number,
  size: number,
  from: number,
  scale: number
): number[] =>
  Array.from(
    { length: count - 1 },
    (_, index) => (((index + 1) * size) / count - from) / scale
  );

/** How wide the widest text of a box is with its name on the lines it needs. */
const widthsOf = (box: PosterBox, text: TextMeasure) => {
  const { measure, nameStyle, words } = text;
  const name = words.name(box.personId, nameStyle);
  const others = [
    measure(box.years ?? words.years(box.personId)) * YEARS_SIZE,
    box.portrait ? PORTRAIT_SIZE : 0,
    box.note ? Math.min(NAME_ROOM, measure(box.note) * NOTE_SIZE) : 0,
    ...box.partners.map((partner, index) =>
      Math.min(
        NAME_ROOM,
        measure(
          `${box.partners.length > 1 ? `∞${index + 1} ` : "∞ "}${words.name(partner, "short")}`
        ) * PARTNER_SIZE
      )
    ),
  ];
  const whole = boxName(name, measure);
  const nameWidth = (lines: readonly string[]) =>
    Math.max(...lines.map((line) => measure(line, true))) * whole.fontSize;
  return {
    lines: whole.lines.length,
    name,
    others: Math.max(...others),
    size: whole.fontSize,
    whole: Math.max(nameWidth(whole.lines), ...others),
  };
};

/** The room beside a crease a box's texts take, or none where they do not fit. */
const roomBeside = (
  box: PosterBox,
  x: number,
  creases: readonly number[],
  clear: number,
  text: TextMeasure
): (Pick<PosterBox, "room"> & { extra: number }) | null => {
  const inside = creases.filter(
    (crease) => crease > x - clear && crease < x + BOX_WIDTH + clear
  );
  if (inside.length === 0) {
    return { extra: 0 };
  }
  const needs = widthsOf(box, text);
  const middle = x + BOX_WIDTH / 2;
  if (
    inside.every(
      (crease) => Math.abs(crease - middle) >= needs.whole / 2 + clear
    )
  ) {
    return { extra: 0 };
  }
  const edges = [
    x + BOX_PAD - clear,
    ...inside,
    x + BOX_WIDTH - BOX_PAD + clear,
  ];
  let widest = { left: 0, width: 0 };
  for (const [index, edge] of edges.entries()) {
    const next = edges[index + 1];
    const left = edge + clear;
    const width = (next ?? edge) - clear - left;
    if (next !== undefined && width > widest.width) {
      widest = { left: left - x, width };
    }
  }
  if (widest.width < needs.others) {
    return null;
  }
  const { lines, fontSize } = boxName(needs.name, text.measure, widest.width);
  // Names stay as large as they were: a smaller one is no way out.
  if (fontSize < needs.size - 0.01) {
    return null;
  }
  return {
    extra:
      box.partners.length > 0
        ? Math.max(0, lines.length - needs.lines) * NAME_SIZE * NAME_LEADING
        : 0,
    room: widest,
  };
};

interface Sizes {
  /** Sheet edges in the drawing's mm: no box is pushed past them. */
  low: Record<Axis, number>;
  high: Record<Axis, number>;
}

const lengthOf = (box: PosterBox, axis: Axis): number =>
  axis === "x" ? BOX_WIDTH : box.height;

const other = (axis: Axis): Axis => (axis === "x" ? "y" : "x");

/** Whether two boxes share a stretch across `axis`, so one can push the other. */
const inWay = (a: PosterBox, b: PosterBox, axis: Axis): boolean => {
  const across = other(axis);
  return (
    a[across] < b[across] + lengthOf(b, across) + LEAST_GAP &&
    b[across] < a[across] + lengthOf(a, across) + LEAST_GAP
  );
};

/** A box pushed onto a crease goes on in the same direction until it is over it. */
const acrossCrease = (
  box: PosterBox,
  axis: Axis,
  by: number,
  hit: (box: PosterBox) => boolean
): PosterBox => {
  const step = Math.sign(by) * STEP;
  for (let on = 0; Math.abs(on) <= FARTHEST; on += step) {
    const next = { ...box, [axis]: box[axis] + on };
    if (!hit(next)) {
      return next;
    }
  }
  return box;
};

/**
 * Where `near` goes once `box` stands at `placed`: where it is (`stays`), on
 * by the least gap, or `blocked` where it would have to go the other way.
 */
const makesWay = (
  near: PosterBox,
  box: PosterBox,
  placed: PosterBox,
  axis: Axis,
  by: number
): number | "stays" | "blocked" => {
  const from = placed[axis];
  const end = from + lengthOf(box, axis);
  const nearEnd = near[axis] + lengthOf(near, axis);
  if (near[axis] >= end + LEAST_GAP || nearEnd <= from - LEAST_GAP) {
    return "stays";
  }
  const closeBefore =
    near[axis] < box[axis] + lengthOf(box, axis) + LEAST_GAP &&
    nearEnd > box[axis] - LEAST_GAP;
  if (closeBefore) {
    // Close already: that may stay so, but not become an overlap.
    return near[axis] < end && nearEnd > from ? "blocked" : "stays";
  }
  const ahead = by > 0 ? near[axis] >= box[axis] : near[axis] <= box[axis];
  if (!ahead) {
    return "blocked";
  }
  return by > 0 ? end + LEAST_GAP : from - LEAST_GAP - lengthOf(near, axis);
};

/**
 * Where the boxes stand once `index` has moved by `by` along `axis` and has
 * pushed those in its way; `null` where they would leave the sheet or too
 * many had to move.
 */
const pushed = (
  boxes: readonly PosterBox[],
  index: number,
  axis: Axis,
  by: number,
  hit: (box: PosterBox) => boolean,
  sizes: Sizes
): Map<number, PosterBox> | null => {
  const moved = new Map<number, PosterBox>();
  const queue: { index: number; to: number }[] = [
    { index, to: (boxes[index]?.[axis] ?? 0) + by },
  ];
  for (let next = queue.shift(); next; next = queue.shift()) {
    const box = moved.get(next.index) ?? boxes[next.index];
    if (!box || moved.size > MOST_PUSHED) {
      return null;
    }
    const placed = acrossCrease({ ...box, [axis]: next.to }, axis, by, hit);
    if (
      placed[axis] < sizes.low[axis] ||
      placed[axis] + lengthOf(box, axis) > sizes.high[axis]
    ) {
      return null;
    }
    moved.set(next.index, placed);
    for (const [each, plain] of boxes.entries()) {
      const near = moved.get(each) ?? plain;
      if (each === next.index || !inWay(placed, near, axis)) {
        continue;
      }
      const to = makesWay(near, box, placed, axis, by);
      if (to === "blocked") {
        return null;
      }
      if (to !== "stays") {
        queue.push({ index: each, to });
      }
    }
  }
  return moved;
};

/** Steps away from 0: 1, -1, 2, -2, … */
const steps = (): number[] => {
  const all: number[] = [];
  for (let by = STEP; by <= FARTHEST; by += STEP) {
    all.push(by, -by);
  }
  return all;
};
const STEPS = steps();

/** Whether a crease runs through the texts of a box from side to side. */
const cutAcross = (
  box: PosterBox,
  creases: readonly number[],
  clear: number
): boolean =>
  creases.some(
    (crease) =>
      crease > box.y + TEXT_INSET - clear &&
      crease < box.y + box.height - TEXT_INSET + clear
  );

/**
 * Moves every box that `hit` finds on a crease to the nearest place where
 * neither it nor a box it pushes is on one.
 */
const stepAside = (
  boxes: PosterBox[],
  axis: Axis,
  hit: (box: PosterBox) => boolean,
  sizes: Sizes
): void => {
  for (let index = 0; index < boxes.length; index += 1) {
    const box = boxes[index];
    if (!box || !hit(box)) {
      continue;
    }
    for (const by of STEPS) {
      if (hit({ ...box, [axis]: box[axis] + by })) {
        continue;
      }
      const moved = pushed(boxes, index, axis, by, hit, sizes);
      if (
        moved &&
        [...moved].every(([each, placed]) => {
          const plain = boxes[each];
          return !hit(placed) || (plain !== undefined && hit(plain));
        })
      ) {
        for (const [each, placed] of moved) {
          boxes[each] = placed;
        }
        break;
      }
    }
  }
};

/**
 * A box that needs `extra` height for its name on two lines: down, or up
 * where a neighbour stands below; `null` where neither is free.
 */
const grown = (
  boxes: readonly PosterBox[],
  index: number,
  extra: number
): PosterBox | null => {
  const box = boxes[index];
  if (!box || extra === 0) {
    return box ?? null;
  }
  const taller = { ...box, height: box.height + extra };
  const free = (at: PosterBox): boolean =>
    boxes.every(
      (each, place) =>
        place === index ||
        !inWay(at, each, "x") ||
        each.x >= at.x + BOX_WIDTH ||
        each.x + BOX_WIDTH <= at.x
    );
  return (
    [taller, { ...taller, y: box.y - extra }].find((each) => free(each)) ?? null
  );
};

type Point = [number, number];

/** How far each box has moved, asked by a point of the drawing before. */
const movesAt = (
  before: readonly PosterBox[],
  after: readonly PosterBox[]
): ((point: Point | undefined) => Point | null) => {
  const moves = before.flatMap((box, index) => {
    const now = after[index];
    return now && (now.x !== box.x || now.y !== box.y)
      ? [{ box, by: [now.x - box.x, now.y - box.y] satisfies Point }]
      : [];
  });
  return (point) => {
    if (!point) {
      return null;
    }
    const [x, y] = point;
    return (
      moves.find(
        ({ box }) =>
          x > box.x - AT_BOX &&
          x < box.x + BOX_WIDTH + AT_BOX &&
          y > box.y - AT_BOX &&
          y < box.y + box.height + AT_BOX
      )?.by ?? null
    );
  };
};

/**
 * A line whose first point goes along by `by`. An elbow keeps its right
 * angles: the points straight ahead of the first move with it across that
 * stretch. A curve bends after it over a short length.
 */
const followed = (line: readonly Point[], by: Point): Point[] => {
  const [first] = line;
  if (!first) {
    return [];
  }
  if (line.length > ELBOW_POINTS) {
    let along = 0;
    return line.map((point, index): Point => {
      const last = line[index - 1] ?? point;
      along += Math.hypot(point[0] - last[0], point[1] - last[1]);
      const share = Math.max(0, 1 - along / FOLLOWS);
      return [point[0] + by[0] * share, point[1] + by[1] * share];
    });
  }
  let stillX = true;
  let stillY = true;
  return line.map((point, index): Point => {
    if (index === 0) {
      return [point[0] + by[0], point[1] + by[1]];
    }
    stillX &&= Math.abs(point[0] - first[0]) < AT_BOX;
    stillY &&= Math.abs(point[1] - first[1]) < AT_BOX;
    return [point[0] + (stillX ? by[0] : 0), point[1] + (stillY ? by[1] : 0)];
  });
};

/**
 * The middle of a short text moved off a crease it would lie on, to the
 * nearer side that `free` allows; it stays where neither is.
 */
const beside = (
  middle: number,
  half: number,
  creases: readonly number[],
  clear: number,
  free: (middle: number) => boolean = () => true
): number => {
  const crease = creases.find((each) => Math.abs(each - middle) < half + clear);
  if (crease === undefined) {
    return middle;
  }
  return (
    [crease - half - clear, crease + half + clear]
      .toSorted((a, b) => Math.abs(a - middle) - Math.abs(b - middle))
      .find((each) => free(each)) ?? middle
  );
};

/** Boxes keep this far from the edge of the sheet, in mm on the paper. */
const EDGE = 11;
/** Height of the year two people married, as tree-art sets it. */
const COUPLE_SIZE = 2.6;
/** The first boxes may move this much closer to the name of their generation. */
const LABEL_ROOM = 5;
/** And the last ones this much closer to the legend at the foot. */
const FOOT_ROOM = 2.5;

/** The layout standing at `left`, `top` of `fit`, its names off the creases. */
const dodged = (
  layout: PosterLayout,
  fit: FoldFit,
  text: TextMeasure
): PosterLayout => {
  const { left, top, panels, scale, width, height } = fit;
  const fold = { left, panels, top };
  if (layout.boxes.length > MOST_BOXES) {
    return { ...layout, fold };
  }
  const clear = CREASE_ROOM / scale;
  const down = creasesOf(panels.columns, width, left, scale);
  const across = creasesOf(panels.rows, height, top, scale);
  // The names of the panels stand in the outer margin.
  const edge = EDGE;
  const frame = frameOf(layout, width, height);
  const sizes: Sizes = {
    high: {
      x: (width - edge - left) / scale,
      y:
        (height - Math.max(edge, frame.margin + frame.foot) - top) / scale +
        FOOT_ROOM,
    },
    low: {
      x: (edge - left) / scale,
      // The names of the generations stand above the first boxes.
      y: Math.min(...layout.boxes.map(({ y }) => y)) - LABEL_ROOM,
    },
  };
  const boxes = [...layout.boxes];
  const noRoom = (box: PosterBox): boolean =>
    roomBeside(box, box.x, down, clear, text) === null;
  stepAside(boxes, "x", noRoom, sizes);
  stepAside(boxes, "y", (box) => cutAcross(box, across, clear), sizes);
  const placed = [...boxes];
  for (const [index, box] of boxes.entries()) {
    const found = roomBeside(box, box.x, down, clear, text);
    const roomy = found?.room && grown(placed, index, found.extra);
    if (roomy) {
      placed[index] = { ...roomy, room: found.room };
    }
  }
  const moveAt = movesAt(layout.boxes, boxes);
  const follow = (line: Point[]): Point[] => {
    const start = moveAt(line[0]);
    const end = moveAt(line.at(-1));
    const begun = start ? followed(line, start) : line;
    return end ? followed(begun.toReversed(), end).toReversed() : begun;
  };
  return {
    ...layout,
    boxes: placed,
    couples: layout.couples?.map((couple) => {
      const half = (text.measure(couple.text ?? "") * COUPLE_SIZE) / 2;
      const free = (middle: number): boolean =>
        placed.every(
          ({ x, y, height: high }) =>
            middle + half < x ||
            middle - half > x + BOX_WIDTH ||
            couple.y < y ||
            couple.y - COUPLE_SIZE > y + high
        );
      return { ...couple, x: beside(couple.x, half, down, clear, free) };
    }),
    fold,
    halfLines: layout.halfLines?.map(follow),
    lines: layout.lines.map(follow),
    rows: layout.rows?.map((row) => {
      const half =
        (text.measure(row.label) * ROW_FONT + row.label.length * ROW_SPACING) /
        2;
      return {
        ...row,
        ...(row.x === undefined ? {} : { x: beside(row.x, half, down, clear) }),
        y: beside(row.y, ROW_FONT / 2, across, clear),
      };
    }),
  };
};

/** The places tried, in thirds of the room to spare on either side. */
const THIRDS = [0, 1, -1, 2, -2, 3, -3] as const;

/** Places for the drawing of `fit`, the middle of the sheet first. */
const placesFor = (layout: PosterLayout, fit: FoldFit): FoldFit[] => {
  const { width, height, scale } = fit;
  const frame = frameOf(layout, width, height);
  const spareX = Math.max(
    0,
    width / 2 - frame.margin - (layout.width * scale) / 2
  );
  const spareY = Math.max(0, frame.room - drawingHeight(layout) * scale) / 2;
  const middle = {
    left: (width - layout.width * scale) / 2,
    top: frame.margin + frame.head + spareY,
  };
  return THIRDS.flatMap((i) =>
    THIRDS.map((j) => ({
      far: Math.hypot((spareX * i) / 3, (spareY * j) / 3),
      fit: {
        ...fit,
        left: middle.left + (spareX * i) / 3,
        top: middle.top + (spareY * j) / 3,
      },
    }))
  )
    .toSorted((a, b) => a.far - b.far)
    .map((place) => place.fit);
};

/**
 * The layout as it goes on the sheet of `fit`: as near the middle as all its
 * names come off the creases, or where the fewest stay on one.
 */
export const onFoldedSheet = (
  layout: PosterLayout,
  fit: FoldFit,
  text: TextMeasure
): PosterLayout => {
  if (layout.boxes.length > MOST_BOXES) {
    return dodged(layout, fit, text);
  }
  let best = dodged(layout, fit, text);
  let fewest = Number.POSITIVE_INFINITY;
  for (const place of [...placesFor(layout, fit), fit]) {
    const placed = dodged(layout, place, text);
    const crossed = namesOnCreases(placed, place, text);
    if (crossed < fewest) {
      best = placed;
      fewest = crossed;
    }
    if (crossed === 0) {
      break;
    }
  }
  return best;
};
