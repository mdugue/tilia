import { CREASE_ROOM, namesOnCreases, TEXT_INSET } from "./fold";
import type { FoldFit, TextMeasure } from "./fold";
import {
  boxName,
  BOX_WIDTH,
  COUPLE_SIZE,
  NAME_ROOM,
  PARTNER_SIZE,
  PORTRAIT_SIZE,
  partnerMark,
  ROW_FONT,
  rowWidth,
  YEARS_SIZE,
} from "./layout";
import type { PosterBox, PosterLayout } from "./layout";
import { creasesOf, readableShare } from "./paper";
import { drawingHeight, frameOf } from "./register";

/*
 * On a sheet to fold names keep off the creases as far as the tree stays as
 * tidy as it was: a box steps aside together with those it stands in line
 * with, and pushes its neighbours a little closer together. The lines to it
 * go along. The texts keep the middle of their box, and a name that finds
 * no such way out stays on the crease.
 */

type Axis = "x" | "y";

/** Boxes pushed together keep this much room between them, in the drawing's mm. */
const LEAST_GAP = 1;
/** Boxes are tried this far from their place, in steps of this. */
const STEP = 1;
const FARTHEST = 44;
/** One line of boxes moves no more than this many others. */
const MOST_PUSHED = 14;
/** Boxes this close to the same place stand in one line. */
const IN_LINE = 0.5;
/** Larger trees are unreadable on any sheet, so they are left as they are. */
const MOST_BOXES = 1500;
/** So is any tree on a sheet where half its names are smaller than this, in points. */
const LEAST_POINTS = 2;
const LEAST_SHARE = 0.5;
/** A point this close to a box is the end of a line to it. */
const AT_BOX = 0.6;
/** A finely bent line follows its box over this length, not as a whole. */
const FOLLOWS = 20;
/** A line with more points than an elbow has is a curve. */
const ELBOW_POINTS = 6;
/** With this many each end has a stretch of its own, with a bend between them. */
const WHOLE_ELBOW = 4;

/** Half the width of the widest text in a box. */
const halfTextOf = (box: PosterBox, text: TextMeasure): number => {
  const { measure, nameStyle, words } = text;
  return (
    Math.max(
      boxName(words.name(box.personId, nameStyle), measure).width,
      measure(box.years ?? words.years(box.personId)) * YEARS_SIZE,
      box.portrait ? PORTRAIT_SIZE : 0,
      ...box.partners.map((partner, index) =>
        Math.min(
          NAME_ROOM,
          measure(
            `${partnerMark(index, box.partners.length)}${words.name(partner, "short")}`
          ) * PARTNER_SIZE
        )
      )
    ) / 2
  );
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

type Hit = (box: PosterBox) => boolean;

/** Boxes that move together, by their place in the list. */
type Line = readonly number[];

/** The boxes in lines: those of a generation that share their place along `axis`. */
const linesOf = (boxes: readonly PosterBox[], axis: Axis): Line[] => {
  const order = boxes
    .map((box, index) => ({ at: box[axis], generation: box.generation, index }))
    .toSorted((a, b) => a.generation - b.generation || a.at - b.at);
  const lines: number[][] = [];
  let last: (typeof order)[number] | undefined;
  for (const each of order) {
    if (last?.generation === each.generation && each.at - last.at < IN_LINE) {
      lines.at(-1)?.push(each.index);
    } else {
      lines.push([each.index]);
    }
    last = each;
  }
  return lines;
};

const boxesOf = (boxes: readonly PosterBox[], line: Line): PosterBox[] =>
  line.flatMap((index) => boxes[index] ?? []);

const movedBy = (box: PosterBox, axis: Axis, by: number): PosterBox => ({
  ...box,
  [axis]: box[axis] + by,
});

const hitsIn = (boxes: readonly PosterBox[], hit: Hit): number =>
  boxes.filter((box) => hit(box)).length;

/** A line pushed onto a crease goes on in the same direction until it is over it. */
const acrossCrease = (
  line: readonly PosterBox[],
  axis: Axis,
  by: number,
  hit: Hit
): number => {
  const before = hitsIn(line, hit);
  const step = Math.sign(by) * STEP;
  for (let on = by; Math.abs(on - by) <= FARTHEST; on += step) {
    const now = hitsIn(
      line.map((box) => movedBy(box, axis, on)),
      hit
    );
    if (now <= before) {
      return on;
    }
  }
  return by;
};

/**
 * How far `line` has to go on so that nothing in it is in the way of
 * `placed`, which stood at `from`; `null` where it would have to go back.
 */
const pushFor = (
  line: readonly PosterBox[],
  from: readonly PosterBox[],
  placed: readonly PosterBox[],
  axis: Axis,
  by: number
): number | null => {
  let push = 0;
  for (const [index, box] of from.entries()) {
    const now = placed[index];
    if (!now) {
      continue;
    }
    for (const near of line) {
      if (!inWay(now, near, axis)) {
        continue;
      }
      const to = makesWay(near, box, now, axis, by);
      if (to === "blocked") {
        return null;
      }
      if (to !== "stays" && Math.abs(to - near[axis]) > Math.abs(push)) {
        push = to - near[axis];
      }
    }
  }
  return push;
};

/**
 * How far every line has moved once `first` has by `by` along `axis` and has
 * pushed those in its way; `null` where they would leave the sheet or too
 * many had to move.
 */
const pushed = (
  boxes: readonly PosterBox[],
  lines: readonly Line[],
  first: Line,
  axis: Axis,
  by: number,
  hit: Hit,
  sizes: Sizes
): Map<Line, PosterBox[]> | null => {
  const moved = new Map<Line, PosterBox[]>();
  const queue = [{ by, line: first }];
  for (let next = queue.shift(); next; next = queue.shift()) {
    const from = moved.get(next.line) ?? boxesOf(boxes, next.line);
    if (moved.size > MOST_PUSHED) {
      return null;
    }
    const go =
      next.line === first ? next.by : acrossCrease(from, axis, next.by, hit);
    const placed = from.map((box) => movedBy(box, axis, go));
    if (
      placed.some(
        (box) =>
          box[axis] < sizes.low[axis] ||
          box[axis] + lengthOf(box, axis) > sizes.high[axis]
      )
    ) {
      return null;
    }
    moved.set(next.line, placed);
    for (const line of lines) {
      if (line === next.line) {
        continue;
      }
      const near = moved.get(line) ?? boxesOf(boxes, line);
      const push = pushFor(near, from, placed, axis, by);
      if (push === null) {
        return null;
      }
      if (push !== 0) {
        queue.push({ by: push, line });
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
 * Moves every line that `hit` finds on a crease to the nearest place where
 * the fewest names of it and of the lines it pushes are on one.
 */
const stepAside = (
  boxes: PosterBox[],
  axis: Axis,
  hit: Hit,
  sizes: Sizes
): void => {
  const lines = linesOf(boxes, axis);
  for (const line of lines) {
    const here = boxesOf(boxes, line);
    let fewest = hitsIn(here, hit);
    let best: Map<Line, PosterBox[]> | null = null;
    for (const by of fewest > 0 ? STEPS : []) {
      const there = here.map((box) => movedBy(box, axis, by));
      if (hitsIn(there, hit) >= fewest) {
        continue;
      }
      const moved = pushed(boxes, lines, line, axis, by, hit, sizes);
      if (!moved) {
        continue;
      }
      let more = 0;
      for (const [each, placed] of moved) {
        more += hitsIn(placed, hit);
        if (each !== line) {
          more -= hitsIn(boxesOf(boxes, each), hit);
        }
      }
      if (more < fewest) {
        fewest = more;
        best = moved;
      }
      if (fewest <= 0) {
        break;
      }
    }
    for (const [each, placed] of best ?? []) {
      for (const [place, index] of each.entries()) {
        const box = placed[place];
        if (box) {
          boxes[index] = box;
        }
      }
    }
  }
};

type Point = [number, number];
/** The end of a line that lies on another line, not at a box. */
interface FreeEnd {
  at: Point;
  by: Point;
}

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

/** Whether a line runs only across and down, however often it turns. */
const isSquare = (line: readonly Point[]): boolean =>
  line.every(([x, y], index) => {
    const [lastX, lastY] = line[index - 1] ?? [x, y];
    return Math.abs(x - lastX) < 0.01 || Math.abs(y - lastY) < 0.01;
  });

/**
 * A line whose first point goes along by `by`. An elbow keeps its right
 * angles: the points straight ahead of the first move with it across that
 * stretch, up to its middle, as the rest belongs to its other end. A curve
 * bends after it over a short length.
 */
const followed = (line: readonly Point[], by: Point): Point[] => {
  const [first] = line;
  if (!first) {
    return [];
  }
  if (line.length > ELBOW_POINTS && !isSquare(line)) {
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
    if (line.length >= WHOLE_ELBOW && index >= line.length / 2) {
      return point;
    }
    stillX &&= Math.abs(point[0] - first[0]) < AT_BOX;
    stillY &&= Math.abs(point[1] - first[1]) < AT_BOX;
    return [point[0] + (stillX ? by[0] : 0), point[1] + (stillY ? by[1] : 0)];
  });
};

/** A straight line both of whose ends go along: it bends in its middle where they part. */
const bothMoved = (
  line: readonly Point[],
  start: Point,
  end: Point
): Point[] => {
  const [first = [0, 0], last = first] = line;
  const from: Point = [first[0] + start[0], first[1] + start[1]];
  const to: Point = [last[0] + end[0], last[1] + end[1]];
  if (!isSquare(line) || isSquare([from, to])) {
    return [from, to];
  }
  const down = Math.abs(first[0] - last[0]) < 0.01;
  const middle = down ? (from[1] + to[1]) / 2 : (from[0] + to[0]) / 2;
  return down
    ? [from, [from[0], middle], [to[0], middle], to]
    : [from, [middle, from[1]], [middle, to[1]], to];
};

const samePlace = (a: Point, b: Point): boolean =>
  Math.abs(a[0] - b[0]) < AT_BOX && Math.abs(a[1] - b[1]) < AT_BOX;

/**
 * `lines` as they were `before` and `after` their boxes moved, each end that
 * met another line's end still meeting it: the line a stack of children
 * hangs from reaches down to the last of them.
 */
const joined = (
  before: readonly Point[][],
  after: readonly Point[][]
): Point[][] => {
  const moved = before.flatMap((line, index): FreeEnd[] => {
    const now = after[index] ?? [];
    return [0, line.length - 1].flatMap((place) => {
      const [from, to] = [line[place], now[place]];
      return from && to && !samePlace(from, to)
        ? [{ at: from, by: [to[0] - from[0], to[1] - from[1]] }]
        : [];
    });
  });
  /** How far the end that met `was` has gone, where this one stayed. */
  const missed = (was: Point | undefined, now: Point | undefined) =>
    was && now && samePlace(was, now)
      ? moved.find(({ at }) => samePlace(at, was))?.by
      : undefined;
  const met = after.map((line, index) => {
    const was = before[index] ?? [];
    const start = missed(was[0], line[0]);
    const end = missed(was.at(-1), line.at(-1));
    const begun = start ? followed(line, start) : line;
    return end ? followed(begun.toReversed(), end).toReversed() : begun;
  });
  // A line down that went aside as a whole takes along what branches off it.
  const aside = before.flatMap((line, index) => {
    const [top, foot] = line;
    const now = met[index]?.[0];
    return line.length === 2 && top && foot && now && now[0] !== top[0]
      ? [{ by: now[0] - top[0], foot, index, top }]
      : [];
  });
  return aside.length === 0
    ? met
    : met.map((line, index) => {
        const reached = (point: Point, place: number): Point => {
          const was = before[index]?.[place];
          const from = was
            ? aside.find(
                ({ foot, index: own, top }) =>
                  own !== index &&
                  top[0] === foot[0] &&
                  Math.abs(was[0] - top[0]) < AT_BOX &&
                  was[1] > Math.min(top[1], foot[1]) - AT_BOX &&
                  was[1] < Math.max(top[1], foot[1]) + AT_BOX
              )
            : undefined;
          return from && was && point[0] === was[0]
            ? [point[0] + from.by, point[1]]
            : point;
        };
        return line.map((point, place) =>
          place === 0 || place === line.length - 1
            ? reached(point, place)
            : point
        );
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

/** Boxes keep this far from the edge of the sheet, in mm on the paper: the names of the panels stand there. */
const EDGE = 11;
/** The first boxes may move this much closer to the name of their generation. */
const LABEL_ROOM = 5;
/** And the last ones this much closer to the legend at the foot. */
const FOOT_ROOM = 2.5;

/** How far the boxes that `inside` finds have moved, where all did alike; else not at all. */
const sharedMove = (
  before: readonly PosterBox[],
  after: readonly PosterBox[],
  axis: Axis,
  inside: Hit
): number => {
  const moves = before.flatMap((box, index) => {
    const now = after[index];
    return now && inside(box) ? [now[axis] - box[axis]] : [];
  });
  const [first = 0] = moves;
  return moves.every((move) => Math.abs(move - first) < IN_LINE) ? first : 0;
};

const middleOf = (box: PosterBox, axis: Axis): number =>
  box[axis] + lengthOf(box, axis) / 2;

/** The generations' bands, each where its boxes went. */
const bandsAfter = (
  bands: PosterLayout["bands"],
  before: readonly PosterBox[],
  after: readonly PosterBox[]
): PosterLayout["bands"] =>
  bands?.map((band) => {
    if (band.kind === "ring") {
      return band;
    }
    const by = sharedMove(
      before,
      after,
      band.kind === "column" ? "x" : "y",
      (box) =>
        band.kind === "column"
          ? middleOf(box, "x") > band.left && middleOf(box, "x") < band.right
          : middleOf(box, "y") > band.top && middleOf(box, "y") < band.bottom
    );
    return band.kind === "column"
      ? { ...band, left: band.left + by, right: band.right + by }
      : { ...band, bottom: band.bottom + by, top: band.top + by };
  });

/** The boxes of a layout at the place of `fit`, off the creases; `halves` are the half widths of their texts. */
const boxesAside = (
  layout: PosterLayout,
  fit: FoldFit,
  halves: ReadonlyMap<string, number>
): PosterBox[] => {
  const { left, top, panels, scale, width, height } = fit;
  const clear = CREASE_ROOM / scale;
  const down = creasesOf(panels.columns, width, left, scale);
  const across = creasesOf(panels.rows, height, top, scale);
  const frame = frameOf(layout, width, height);
  const sizes: Sizes = {
    high: {
      x: (width - EDGE - left) / scale,
      y:
        (height - Math.max(EDGE, frame.margin + frame.foot) - top) / scale +
        FOOT_ROOM,
    },
    low: {
      x: (EDGE - left) / scale,
      // The names of the generations stand above the first boxes.
      y: Math.min(...layout.boxes.map(({ y }) => y)) - LABEL_ROOM,
    },
  };
  const boxes = [...layout.boxes];
  const cutDown = (box: PosterBox): boolean => {
    const middle = box.x + BOX_WIDTH / 2;
    const half = (halves.get(box.personId) ?? 0) + clear;
    return down.some((crease) => Math.abs(crease - middle) < half);
  };
  stepAside(boxes, "x", cutDown, sizes);
  stepAside(boxes, "y", (box) => cutAcross(box, across, clear), sizes);
  return boxes;
};

/** The layout at the place of `fit` with its boxes where `boxesAside` put them, and everything that goes along. */
const withBoxes = (
  layout: PosterLayout,
  { left, top, panels, scale, width, height }: FoldFit,
  { measure }: TextMeasure,
  boxes: PosterBox[]
): PosterLayout => {
  const clear = CREASE_ROOM / scale;
  const down = creasesOf(panels.columns, width, left, scale);
  const across = creasesOf(panels.rows, height, top, scale);
  const boxMove = movesAt(layout.boxes, boxes);
  const moveOf = new Map(
    layout.boxes.map((box, index) => {
      const now = boxes[index] ?? box;
      return [
        box.personId,
        [now.x - box.x, now.y - box.y] satisfies Point,
      ] as const;
    })
  );
  /** How far the middle between these persons' boxes has moved. */
  const meanMove = (persons: readonly string[]): Point => {
    let [x, y] = [0, 0];
    for (const id of persons) {
      const [byX, byY] = moveOf.get(id) ?? [0, 0];
      x += byX / persons.length;
      y += byY / persons.length;
    }
    return [x, y];
  };
  const follow = (line: Point[], from: readonly string[] = []): Point[] => {
    const start = from.length > 0 ? meanMove(from) : boxMove(line[0]);
    const end = boxMove(line.at(-1));
    if (start && end && line.length === 2) {
      return bothMoved(line, start, end);
    }
    const begun = start ? followed(line, start) : line;
    return end ? followed(begun.toReversed(), end).toReversed() : begun;
  };
  /** The name of a generation goes along with the boxes it is centred on. */
  const along = (middle: number, axis: Axis): number =>
    middle +
    sharedMove(
      layout.boxes,
      boxes,
      axis,
      (box) => Math.abs(middleOf(box, axis) - middle) < AT_BOX
    );
  return {
    ...layout,
    bands: bandsAfter(layout.bands, layout.boxes, boxes),
    boxes,
    couples: layout.couples?.map((before) => {
      const [byX, byY] = layout.lineFrom
        ? meanMove([before.first, before.second])
        : [0, 0];
      const couple = { ...before, x: before.x + byX, y: before.y + byY };
      const half = (measure(couple.text ?? "") * COUPLE_SIZE) / 2;
      const free = (middle: number): boolean =>
        boxes.every(
          ({ x, y, height: high }) =>
            middle + half < x ||
            middle - half > x + BOX_WIDTH ||
            couple.y < y ||
            couple.y - COUPLE_SIZE > y + high
        );
      return { ...couple, x: beside(couple.x, half, down, clear, free) };
    }),
    fold: { left, panels, top },
    halfLines: layout.halfLines?.map((line, index) =>
      follow(line, layout.halfFrom?.[index])
    ),
    lines: joined(
      layout.lines,
      layout.lines.map((line, index) => follow(line, layout.lineFrom?.[index]))
    ),
    rows: layout.rows?.map((row) => {
      const half = rowWidth(row.label, measure) / 2;
      return {
        ...row,
        ...(row.x === undefined
          ? {}
          : { x: beside(along(row.x, "x"), half, down, clear) }),
        y: beside(
          row.x === undefined ? along(row.y, "y") : row.y,
          ROW_FONT / 2,
          across,
          clear
        ),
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
 * names come off the creases, or where the fewest stay on one; and how many
 * do.
 */
export const onFoldedSheet = (
  layout: PosterLayout,
  fit: FoldFit,
  text: TextMeasure
): { layout: PosterLayout; crossed: number } => {
  const { left, panels, scale, top } = fit;
  if (
    layout.boxes.length > MOST_BOXES ||
    readableShare(layout.nameSizes, scale, LEAST_POINTS) < LEAST_SHARE
  ) {
    const asLaid = { ...layout, fold: { left, panels, top } };
    return { crossed: namesOnCreases(asLaid, fit, text), layout: asLaid };
  }
  const halves = new Map(
    layout.boxes.map((box) => [box.personId, halfTextOf(box, text)])
  );
  let best = { boxes: layout.boxes, crossed: Infinity, place: fit };
  for (const place of placesFor(layout, fit)) {
    const boxes = boxesAside(layout, place, halves);
    const fold = { left: place.left, panels, top: place.top };
    const crossed = namesOnCreases({ ...layout, boxes, fold }, place, text);
    if (crossed < best.crossed) {
      best = { boxes, crossed, place };
    }
    if (crossed === 0) {
      break;
    }
  }
  return {
    crossed: best.crossed,
    layout: withBoxes(layout, best.place, text, best.boxes),
  };
};
