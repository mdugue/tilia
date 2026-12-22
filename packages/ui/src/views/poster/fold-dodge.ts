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
 * go along, and none gets a bend it did not have: boxes joined by a straight
 * line move as one. The texts keep the middle of their box, and a name that finds
 * no such way out stays on the crease.
 */

type Axis = "x" | "y";

/** Boxes pushed together keep this much room between them, in the drawing's mm. */
const LEAST_GAP = 3;
/** And this much before a pile, whose rail stands there. */
const RAIL_GAP = 6;
/** Boxes are tried this far from their place, in steps of this. */
const STEP = 1;
const FARTHEST = 44;
/** One line of boxes moves no more than this many others. */
const MOST_PUSHED = 14;
/** A bend in a line keeps at least this much between its two ends, or what it had. */
const LEAST_BEND = 3;
/** Children in a pile hang on a rail beside them, by a piece no longer than this. */
const LONGEST_STUB = 4;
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

type Point = [number, number];

const samePlace = (a: Point, b: Point): boolean =>
  Math.abs(a[0] - b[0]) < AT_BOX && Math.abs(a[1] - b[1]) < AT_BOX;

/** Whether a line ends in the short piece from a rail to a box in a pile. */
const endsInStub = (line: readonly Point[]): boolean => {
  const [before, rail, end] = line.slice(-3);
  return (
    before !== undefined &&
    rail !== undefined &&
    end !== undefined &&
    Math.abs(before[0] - rail[0]) < AT_BOX &&
    Math.abs(rail[1] - end[1]) < AT_BOX &&
    Math.abs(rail[0] - end[0]) <= LONGEST_STUB
  );
};

interface Sizes {
  /** Sheet edges in the drawing's mm: no box is pushed past them. */
  low: Record<Axis, number>;
  high: Record<Axis, number>;
  /** The persons in piles, which hang on a rail at their left. */
  piled: ReadonlySet<string>;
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
  by: number,
  { piled }: Sizes
): number | "stays" | "blocked" => {
  const from = placed[axis];
  const long = lengthOf(box, axis);
  const nearLong = lengthOf(near, axis);
  const after = near[axis] >= box[axis];
  // Boxes that were closer than the least gap may stay so, but come no closer.
  const railed = axis === "x" && piled.has((after ? near : box).personId);
  const gap = Math.min(
    railed ? RAIL_GAP : LEAST_GAP,
    after ? near[axis] - box[axis] - long : box[axis] - near[axis] - nearLong
  );
  const limit = after ? from + long + gap : from - gap - nearLong;
  if (after ? near[axis] >= limit - EVEN : near[axis] <= limit + EVEN) {
    return "stays";
  }
  return after === by > 0 ? limit : "blocked";
};

/** Differences below this come from reckoning, not from the drawing. */
const EVEN = 0.01;

type Hit = (box: PosterBox) => boolean;

/** Boxes that move together, by their place in the list. */
type Line = readonly number[];

/** A line between boxes: those it begins between, the one it ends at, and how far that is to the side. */
interface Link {
  from: readonly number[];
  to: number;
  /** Along which it is to the side: across the way the line runs. */
  axis: Axis;
  aside: number;
  line: readonly Point[];
}

const isAt = (box: PosterBox, [x, y]: Point): boolean =>
  x > box.x - AT_BOX &&
  x < box.x + BOX_WIDTH + AT_BOX &&
  y > box.y - AT_BOX &&
  y < box.y + box.height + AT_BOX;

/** What the lines of a tree tie together. */
const linksOf = ({ boxes, lineFrom, lines }: PosterLayout): Link[] => {
  const placeOf = new Map(
    boxes.map(({ personId }, index) => [personId, index])
  );
  return lines.flatMap((line, index): Link[] => {
    const [first] = line;
    const last = line.at(-1);
    const next = line.find((point) => first && !samePlace(first, point));
    if (!(first && last && next)) {
      return [];
    }
    const named = (lineFrom?.[index] ?? []).flatMap(
      (id) => placeOf.get(id) ?? []
    );
    const start = boxes.findIndex((box) => isAt(box, first));
    const from = named.length > 0 || start === -1 ? named : [start];
    const to = boxes.findIndex((box) => isAt(box, last));
    const axis = Math.abs(next[0] - first[0]) < EVEN ? "x" : "y";
    const at = axis === "x" ? 0 : 1;
    // A rail goes where its pile goes, so it is the rail that has to stay aside.
    const foot = (endsInStub(line) ? line.at(-2) : last) ?? last;
    return from.length > 0 && to !== -1
      ? [{ aside: foot[at] - first[at], axis, from, line, to }]
      : [];
  });
};

/** Whether a line loses or turns its bend where its boxes, `laid` at first, stand `now`. */
const kinks = (
  laid: readonly PosterBox[],
  now: readonly PosterBox[],
  links: readonly Link[]
): boolean =>
  links.some(({ aside, axis, from, to }) => {
    const moved = (index: number): number =>
      (now[index]?.[axis] ?? 0) - (laid[index]?.[axis] ?? 0);
    const start = from.reduce((sum, index) => sum + moved(index), 0);
    return (
      (aside + moved(to) - start / from.length) * Math.sign(aside) <
      Math.min(Math.abs(aside), LEAST_BEND) - EVEN
    );
  });

/** Lines of boxes that a straight line joins, made one: they move together or not at all. */
const tied = (
  lines: readonly Line[],
  links: readonly Link[],
  axis: Axis
): Line[] => {
  const groups = lines.map((line) => [...line]);
  const groupOf = new Map(
    groups.flatMap((group) => group.map((index) => [index, group] as const))
  );
  for (const link of links) {
    if (link.axis !== axis || Math.abs(link.aside) > EVEN) {
      continue;
    }
    const into = groupOf.get(link.to);
    for (const index of link.from) {
      const group = groupOf.get(index);
      if (into && group && group !== into) {
        into.push(...group);
        for (const member of group) {
          groupOf.set(member, into);
        }
        group.length = 0;
      }
    }
  }
  return groups.filter((group) => group.length > 0);
};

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
  by: number,
  sizes: Sizes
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
      const to = makesWay(near, box, now, axis, by, sizes);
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
  besides: ReadonlyMap<Line, readonly Line[]>,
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
    for (const line of besides.get(next.line) ?? []) {
      const near = moved.get(line) ?? boxesOf(boxes, line);
      const push = pushFor(near, from, placed, axis, by, sizes);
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

/** For each line the others it can meet when it moves along `axis`: that stays so, whoever moves. */
const besidesOf = (
  boxes: readonly PosterBox[],
  lines: readonly Line[],
  axis: Axis
): Map<Line, Line[]> => {
  const standing = lines.map((line) => ({ line, own: boxesOf(boxes, line) }));
  return new Map(
    standing.map(({ line, own }) => [
      line,
      standing
        .filter(
          (each) =>
            each.line !== line &&
            each.own.some((a) => own.some((b) => inWay(a, b, axis)))
        )
        .map((each) => each.line),
    ])
  );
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

/** `boxes` with the lines of `moved` where they went. */
const withMoved = (
  boxes: readonly PosterBox[],
  moved: ReadonlyMap<Line, readonly PosterBox[]>
): PosterBox[] => {
  const now = [...boxes];
  for (const [line, placed] of moved) {
    for (const [place, index] of line.entries()) {
      const box = placed[place];
      if (box) {
        now[index] = box;
      }
    }
  }
  return now;
};

/** `line` once the boxes at its ends have gone by `start` and `end`; `null` for one that stayed. */
const goneAlong = (
  line: Point[],
  start: Point | null,
  end: Point | null
): Point[] => {
  if (start && end && line.length === 2) {
    return bothMoved(line, start, end);
  }
  const [first, bar] = line;
  const last = line.at(-1);
  if (
    line.length === WHOLE_ELBOW &&
    first &&
    bar &&
    last &&
    Math.abs(first[0] - bar[0]) > EVEN &&
    isSquare(line)
  ) {
    // Between two columns: the piece down stays halfway, however they moved.
    const [startX, startY] = start ?? [0, 0];
    const [endX, endY] = end ?? [0, 0];
    const between = bar[0] + (startX + endX) / 2;
    const from: Point = [first[0] + startX, first[1] + startY];
    const to: Point = [last[0] + endX, last[1] + endY];
    return [from, [between, from[1]], [between, to[1]], to];
  }
  const begun = start ? followed(line, start) : line;
  return end ? followedAtEnd(begun, end) : begun;
};

/** A line may come this far into a box before it counts as running through it. */
const INTO_BOX = 0.5;

const runsThrough = (line: readonly Point[], box: PosterBox): boolean =>
  line.some(([x, y], index) => {
    const [toX, toY] = line[index + 1] ?? [x, y];
    return (
      Math.max(x, toX) > box.x + INTO_BOX &&
      Math.min(x, toX) < box.x + BOX_WIDTH - INTO_BOX &&
      Math.max(y, toY) > box.y + INTO_BOX &&
      Math.min(y, toY) < box.y + box.height - INTO_BOX
    );
  });

/** The line of `link` once its boxes, `drawn` at first, stand `now`. */
const lineOf = (
  { from, line, to }: Link,
  drawn: readonly PosterBox[],
  now: readonly PosterBox[]
): Point[] => {
  const moveOf = (index: number): Point => {
    const [was, is] = [drawn[index], now[index]];
    return was && is ? [is.x - was.x, is.y - was.y] : [0, 0];
  };
  let start: Point = [0, 0];
  for (const [x, y] of from.map(moveOf)) {
    start = [start[0] + x / from.length, start[1] + y / from.length];
  }
  return goneAlong([...line], start, moveOf(to));
};

/**
 * Whether a line runs through a box that it passes by in the drawing, once
 * the boxes of `gone` stand `now`; `lines` is where the lines were before.
 */
const covers = (
  drawn: readonly PosterBox[],
  now: readonly PosterBox[],
  gone: ReadonlySet<number>,
  links: readonly Link[],
  lines: readonly (readonly Point[])[]
): boolean =>
  links.some((link, place) => {
    const went =
      gone.has(link.to) || link.from.some((index) => gone.has(index));
    const line = went ? lineOf(link, drawn, now) : (lines[place] ?? []);
    const meets = (index: number): boolean => {
      const [was, is] = [drawn[index], now[index]];
      return (
        was !== undefined &&
        is !== undefined &&
        runsThrough(line, is) &&
        !runsThrough(link.line, was)
      );
    };
    return went ? now.some((_, index) => meets(index)) : [...gone].some(meets);
  });

/**
 * Moves every line that `hit` finds on a crease to the nearest place where
 * the fewest names of it and of the lines it pushes are on one.
 */
const stepAside = (
  drawn: readonly PosterBox[],
  laid: readonly PosterBox[],
  axis: Axis,
  hit: Hit,
  sizes: Sizes,
  links: readonly Link[]
): readonly PosterBox[] => {
  let boxes = laid;
  const lines = tied(linesOf(laid, axis), links, axis);
  const bent = links.filter((link) => link.axis === axis);
  const besides = besidesOf(laid, lines, axis);
  const linesAt = (now: readonly PosterBox[]) =>
    links.map((link) => lineOf(link, drawn, now));
  let drawnLines = linesAt(boxes);
  for (const line of lines) {
    const here = boxesOf(boxes, line);
    let fewest = hitsIn(here, hit);
    let best: Map<Line, PosterBox[]> | null = null;
    for (const by of fewest > 0 ? STEPS : []) {
      const there = here.map((box) => movedBy(box, axis, by));
      if (hitsIn(there, hit) >= fewest) {
        continue;
      }
      const moved = pushed(boxes, besides, line, axis, by, hit, sizes);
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
        const now = withMoved(boxes, moved);
        const gone = new Set([...moved.keys()].flat());
        if (
          !kinks(laid, now, bent) &&
          !covers(drawn, now, gone, links, drawnLines)
        ) {
          fewest = more;
          best = moved;
        }
      }
      if (fewest <= 0) {
        break;
      }
    }
    if (best) {
      boxes = withMoved(boxes, best);
      drawnLines = linesAt(boxes);
    }
  }
  return boxes;
};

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
    return moves.find(({ box }) => isAt(box, point))?.by ?? null;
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

/** The same for the last point: a pile takes its rail along. */
const followedAtEnd = (line: readonly Point[], by: Point): Point[] => {
  const back = line.toReversed();
  const [end, ...rest] = back;
  if (!(end && endsInStub(line))) {
    return followed(back, by).toReversed();
  }
  const foot: Point = [end[0] + by[0], end[1] + by[1]];
  // A rail straight below its parents has gone aside with them already.
  const [first] = line;
  return rest.length < WHOLE_ELBOW && first
    ? [first, [first[0], foot[1]], foot]
    : [...followed(rest, by).toReversed(), foot];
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
    return end ? followedAtEnd(begun, end) : begun;
  });
  // A line down that went aside as a whole, or the piece down of an elbow
  // between two columns, takes along what branches off it.
  const aside = before.flatMap((line, index) => {
    const [top, foot] = line.length === WHOLE_ELBOW ? line.slice(1, 3) : line;
    const now = met[index]?.[line.length === WHOLE_ELBOW ? 1 : 0];
    const goesDown = line.length === 2 || line.length === WHOLE_ELBOW;
    return goesDown && top && foot && now && now[0] !== top[0]
      ? [{ by: now[0] - top[0], foot, index, top }]
      : [];
  });
  return aside.length === 0
    ? met
    : met.map((line, index) => {
        /** How far aside what the end at `place` branches off has gone. */
        const reached = (place: number): number => {
          const was = before[index]?.[place];
          const from =
            was && line[place]?.[0] === was[0]
              ? aside.find(
                  ({ foot, index: own, top }) =>
                    own !== index &&
                    Math.abs(top[0] - foot[0]) < EVEN &&
                    Math.abs(was[0] - top[0]) < AT_BOX &&
                    was[1] > Math.min(top[1], foot[1]) - AT_BOX &&
                    was[1] < Math.max(top[1], foot[1]) + AT_BOX
                )
              : undefined;
          return from?.by ?? 0;
        };
        const [start, end] = [reached(0), reached(line.length - 1)];
        const begun = start === 0 ? line : followed(line, [start, 0]);
        return end === 0 ? begun : followedAtEnd(begun, [end, 0]);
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
  halves: ReadonlyMap<string, number>,
  links: readonly Link[],
  piled: ReadonlySet<string>
): readonly PosterBox[] => {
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
    piled,
  };
  const cutDown = (box: PosterBox): boolean => {
    const middle = box.x + BOX_WIDTH / 2;
    const half = (halves.get(box.personId) ?? 0) + clear;
    return down.some((crease) => Math.abs(crease - middle) < half);
  };
  return stepAside(
    layout.boxes,
    stepAside(layout.boxes, layout.boxes, "x", cutDown, sizes, links),
    "y",
    (box) => cutAcross(box, across, clear),
    sizes,
    links
  );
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
  const follow = (line: Point[], from: readonly string[] = []): Point[] =>
    goneAlong(
      line,
      from.length > 0 ? meanMove(from) : boxMove(line[0]),
      boxMove(line.at(-1))
    );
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

/** This share of names on a crease is few enough: no other place is tried. */
const FEW = 0.02;
/** The places tried, in thirds of the room to spare on either side. */
const THIRDS = [0, 1, -1, 2, -2, 3, -3] as const;
/** So many of them, the nearest to the middle: more cost time and gain nothing. */
const MOST_PLACES = 17;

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
    .slice(0, MOST_PLACES)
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
  const links = linksOf(layout);
  const piled = new Set(
    layout.lines.flatMap((line) => {
      const end = endsInStub(line) ? line.at(-1) : undefined;
      const box = end && layout.boxes.find((each) => isAt(each, end));
      return box ? [box.personId] : [];
    })
  );
  let best = { boxes: [...layout.boxes], crossed: Infinity, place: fit };
  for (const place of placesFor(layout, fit)) {
    const boxes = [...boxesAside(layout, place, halves, links, piled)];
    const fold = { left: place.left, panels, top: place.top };
    const crossed = namesOnCreases({ ...layout, boxes, fold }, place, text);
    if (crossed < best.crossed) {
      best = { boxes, crossed, place };
    }
    if (crossed <= layout.boxes.length * FEW) {
      break;
    }
  }
  return {
    crossed: best.crossed,
    layout: withBoxes(layout, best.place, text, best.boxes),
  };
};
