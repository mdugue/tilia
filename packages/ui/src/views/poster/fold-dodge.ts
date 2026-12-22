import { connected } from "./everyone/ranks";
import { RAIL } from "./everyone/standing";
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
import type { Couple, PosterBox, PosterLayout } from "./layout";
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
/**
 * And this much before each box: across the sheet the bend stands halfway
 * between two boxes pushed together, down it the year of a wedding needs room.
 */
const LEAST_END = [LEAST_GAP / 2, COUPLE_SIZE + 1.5] as const;
/** Children in a pile hang on a rail beside them, by a piece no longer than this. */
const LONGEST_STUB = RAIL;
/** Differences below this come from reckoning, not from the drawing. */
const EVEN = 0.01;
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

const plus = ([x, y]: Point, [byX, byY]: Point): Point => [x + byX, y + byY];

/** The middle between moves, which is how far the middle of their boxes went. */
const meanOf = (moves: readonly Point[]): Point => {
  let [x, y] = [0, 0];
  for (const [byX, byY] of moves) {
    x += byX / moves.length;
    y += byY / moves.length;
  }
  return [x, y];
};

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

type Hit = (box: PosterBox) => boolean;

/** Boxes that move together, by their place in the list. */
type Line = readonly number[];

/** A line to a box, and what it hangs on. */
interface Link {
  /** The boxes it begins at or between; none where it branches off another line. */
  from: readonly number[];
  /** The line it branches off. */
  off?: Link;
  to: number;
  /** Along which it is to the side: across the way the line runs. */
  axis: Axis;
  /** How far its end is to the side of its beginning. */
  aside: number;
  line: readonly Point[];
  /** Its place among the lines of the layout, those to half brothers and sisters after the others. */
  place: number;
}

const isAt = (box: PosterBox, [x, y]: Point): boolean =>
  x > box.x - AT_BOX &&
  x < box.x + BOX_WIDTH + AT_BOX &&
  y > box.y - AT_BOX &&
  y < box.y + box.height + AT_BOX;

/** Which piece of a line a point lies on, counted from its beginning. */
const pieceAt = (line: readonly Point[], [x, y]: Point): number | undefined => {
  const found = line.slice(1).findIndex(([toX, toY], index) => {
    const [fromX, fromY] = line[index] ?? [toX, toY];
    return (
      x > Math.min(fromX, toX) - AT_BOX &&
      x < Math.max(fromX, toX) + AT_BOX &&
      y > Math.min(fromY, toY) - AT_BOX &&
      y < Math.max(fromY, toY) + AT_BOX
    );
  });
  return found === -1 ? undefined : found;
};

/** How far the place `point` of a line has gone, now that the line `was` is `now`. */
const moveOn = (
  point: Point,
  was: readonly Point[],
  now: readonly Point[]
): Point => {
  const piece = pieceAt(was, point);
  if (piece === undefined || was.length !== now.length) {
    return [0, 0];
  }
  const corner = was.findIndex((each) => samePlace(each, point));
  const [before, after] = [
    was[corner === -1 ? piece : corner],
    now[corner === -1 ? piece : corner],
  ];
  const next = was[piece + 1];
  if (!(before && after && next)) {
    return [0, 0];
  }
  const by: Point = [after[0] - before[0], after[1] - before[1]];
  if (corner !== -1) {
    return by;
  }
  // Between two corners only the way across the piece counts.
  return Math.abs(next[0] - before[0]) < EVEN ? [by[0], 0] : [0, by[1]];
};

/** What the lines of a tree tie together. */
const linksOf = ({
  boxes,
  halfFrom,
  halfLines = [],
  lineFrom,
  lines,
}: PosterLayout): Link[] => {
  const placeOf = new Map(
    boxes.map(({ personId }, index) => [personId, index])
  );
  const all = [
    ...lines.map((line, index) => ({ between: lineFrom?.[index], line })),
    ...halfLines.map((line, index) => ({ between: halfFrom?.[index], line })),
  ];
  const links = all.flatMap(({ between = [], line }, place): Link[] => {
    const [first] = line;
    const last = line.at(-1);
    const next = line.find((point) => first && !samePlace(first, point));
    if (!(first && last && next)) {
      return [];
    }
    const named = between.flatMap((id) => placeOf.get(id) ?? []);
    const start =
      named.length > 0 ? -1 : boxes.findIndex((box) => isAt(box, first));
    const from = start === -1 ? named : [start];
    const to = boxes.findIndex((box) => isAt(box, last));
    const axis = Math.abs(next[0] - first[0]) < EVEN ? "x" : "y";
    const at = axis === "x" ? 0 : 1;
    // A rail goes where its pile goes, so it is the rail that has to stay aside.
    const foot = (endsInStub(line) ? line.at(-2) : last) ?? last;
    return to === -1
      ? []
      : [{ aside: foot[at] - first[at], axis, from, line, place, to }];
  });
  return links.map((link) => {
    const [first] = link.line;
    const off =
      link.from.length === 0 && first
        ? links.find(
            (each) =>
              each.from.length > 0 && pieceAt(each.line, first) !== undefined
          )
        : undefined;
    return off ? { ...link, off } : link;
  });
};

/** Lines of boxes that a straight line joins, made one: they move together or not at all. */
const tied = (lines: readonly Line[], links: readonly Link[]): Line[] => {
  const lineOfBox = new Map(
    lines.flatMap((line, place) => line.map((index) => [index, place] as const))
  );
  const straight = links
    .filter(({ aside }) => Math.abs(aside) <= EVEN)
    .flatMap(({ from, to }) =>
      from.map((index): readonly [number, number] => [
        lineOfBox.get(index) ?? 0,
        lineOfBox.get(to) ?? 0,
      ])
    );
  return connected(lines.length, straight).map((group) =>
    group.flatMap((place) => lines[place] ?? [])
  );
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

/** A line from `from` to `to` that turns twice, at `middle` along `axis`. */
const elbow = (from: Point, to: Point, axis: Axis, middle: number): Point[] =>
  axis === "x"
    ? [from, [middle, from[1]], [middle, to[1]], to]
    : [from, [from[0], middle], [to[0], middle], to];

/** `line` with each end taken along by as much as is given for it. */
const withEnds = (
  line: Point[],
  start: Point | undefined,
  end: Point | undefined,
  shape: readonly Point[] = line
): Point[] => {
  const begun = start ? followed(line, start, shape) : line;
  return end ? followedAtEnd(begun, end) : begun;
};

/** `line` once the boxes at its ends have gone by `start` and `end`. */
const goneAlong = (line: Point[], start: Point, end: Point): Point[] => {
  if (line.length === 2) {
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
    return elbow(
      plus(first, start),
      plus(last, end),
      "x",
      bar[0] + (start[0] + end[0]) / 2
    );
  }
  return withEnds(line, start, end);
};

/** A line that passes by a box keeps this much from it. */
const PASSING = 1.5;

/** Whether a stretch from `from` to `to` meets a box or comes too close to it. */
const meets = (from: Point, to: Point, box: PosterBox): boolean =>
  Math.max(from[0], to[0]) > box.x - PASSING &&
  Math.min(from[0], to[0]) < box.x + BOX_WIDTH + PASSING &&
  Math.max(from[1], to[1]) > box.y - PASSING &&
  Math.min(from[1], to[1]) < box.y + box.height + PASSING;

const meetsBox = (line: readonly Point[], box: PosterBox): boolean =>
  line.some((point, index) => meets(point, line[index + 1] ?? point, box));

/** The line of `link` once its boxes, `drawn` at first, stand `now`. */
const lineOf = (
  { from, line, off, to }: Link,
  drawn: readonly PosterBox[],
  now: readonly PosterBox[]
): Point[] => {
  const moveOf = (index: number): Point => {
    const [was, is] = [drawn[index], now[index]];
    return was && is ? [is.x - was.x, is.y - was.y] : [0, 0];
  };
  const [first] = line;
  const start =
    off && first
      ? moveOn(first, off.line, lineOf(off, drawn, now))
      : meanOf(from.map(moveOf));
  return goneAlong([...line], start, moveOf(to));
};

/** Whether `link` goes along with one of the boxes at `gone`. */
const hangsOn = ({ from, off, to }: Link, gone: ReadonlySet<number>): boolean =>
  gone.has(to) ||
  from.some((index) => gone.has(index)) ||
  (off !== undefined && hangsOn(off, gone));

/**
 * Whether every piece of a line still runs the way it did, and no shorter
 * than it was or than is allowed at least. Of a curve that is asked of its ends.
 */
const keepsShape = (was: readonly Point[], now: readonly Point[]): boolean => {
  if (was.length !== now.length) {
    return false;
  }
  const corners = (line: readonly Point[]): readonly Point[] =>
    isSquare(was) ? line : [...line.slice(0, 1), ...line.slice(-1)];
  const after = corners(now);
  const before = corners(was);
  return before.slice(1).every((to, index) => {
    const atBox = index === 0 || index === before.length - 2;
    const [from, start, end] = [before[index], after[index], after[index + 1]];
    return ([0, 1] as const).every((at) => {
      const least = atBox && before.length > 2 ? LEAST_END[at] : LEAST_BEND;
      const long = to[at] - (from?.[at] ?? 0);
      const left = (end?.[at] ?? 0) - (start?.[at] ?? 0);
      return Math.abs(long) < EVEN
        ? Math.abs(left) < EVEN
        : left * Math.sign(long) > Math.min(Math.abs(long), least) - EVEN;
    });
  });
};

/** A line and the corners of the room it takes, to tell at once which boxes it is nowhere near. */
interface Drawn {
  line: readonly Point[];
  low: Point;
  high: Point;
}

const drawnAs = (line: readonly Point[]): Drawn => {
  const high: Point = [-Infinity, -Infinity];
  const low: Point = [Infinity, Infinity];
  for (const [x, y] of line) {
    high[0] = Math.max(high[0], x);
    high[1] = Math.max(high[1], y);
    low[0] = Math.min(low[0], x);
    low[1] = Math.min(low[1], y);
  }
  return { high, line, low };
};

/** Boxes at a moment of the search, and the lines between them. */
interface Stand {
  boxes: readonly PosterBox[];
  lines: readonly Drawn[];
}

/** `stand` once the boxes at `gone` have moved to where they are in `now`, with the lines to them. */
const standAfter = (
  stand: Stand,
  now: readonly PosterBox[],
  gone: ReadonlySet<number>,
  drawn: readonly PosterBox[],
  links: readonly Link[]
): Stand => ({
  boxes: now,
  lines: stand.lines.map((line, place) => {
    const link = links[place];
    return link && hangsOn(link, gone)
      ? drawnAs(lineOf(link, drawn, now))
      : line;
  }),
});

/**
 * Whether a line of `after` has lost its shape or comes to a box that it
 * passes by in the drawing; only lines and boxes that are not where they were
 * in `before` can.
 */
const spoils = (
  drawn: readonly PosterBox[],
  before: Stand,
  after: Stand,
  gone: ReadonlySet<number>,
  links: readonly Link[]
): boolean => {
  const moved = [...gone];
  const all = drawn.map((_, index) => index);
  return links.some((link, place) => {
    const line = after.lines[place];
    if (!line) {
      return false;
    }
    const stayed = line === before.lines[place];
    return (
      (!stayed && !keepsShape(link.line, line.line)) ||
      (stayed ? moved : all).some((index) => {
        const [was, box] = [drawn[index], after.boxes[index]];
        return (
          was !== undefined &&
          box !== undefined &&
          meets(line.low, line.high, box) &&
          meetsBox(line.line, box) &&
          !meetsBox(link.line, was)
        );
      })
    );
  });
};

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
  if (!laid.some(hit)) {
    return laid;
  }
  const lines = tied(
    linesOf(laid, axis),
    links.filter((link) => link.axis === axis)
  );
  const besides = besidesOf(laid, lines, axis);
  let stand: Stand = {
    boxes: laid,
    lines: links.map((link) => drawnAs(lineOf(link, drawn, laid))),
  };
  for (const line of lines) {
    const here = boxesOf(stand.boxes, line);
    let fewest = hitsIn(here, hit);
    let best: Stand | null = null;
    for (const by of STEPS) {
      if (fewest <= 0) {
        break;
      }
      const there = here.map((box) => movedBy(box, axis, by));
      if (hitsIn(there, hit) >= fewest) {
        continue;
      }
      const moved = pushed(stand.boxes, besides, line, axis, by, hit, sizes);
      if (!moved) {
        continue;
      }
      let more = 0;
      for (const [each, placed] of moved) {
        more += hitsIn(placed, hit);
        if (each !== line) {
          more -= hitsIn(boxesOf(stand.boxes, each), hit);
        }
      }
      if (more >= fewest) {
        continue;
      }
      const now = withMoved(stand.boxes, moved);
      const gone = new Set([...moved.keys()].flat());
      const after = standAfter(stand, now, gone, drawn, links);
      if (!spoils(drawn, stand, after, gone, links)) {
        fewest = more;
        best = after;
      }
    }
    stand = best ?? stand;
  }
  return stand.boxes;
};

/** The end of a line that lies on another line, not at a box. */
interface FreeEnd {
  at: Point;
  by: Point;
}

/** How far each box has moved, asked by a point of the drawing before. */
const movesAt =
  (
    before: readonly PosterBox[],
    after: readonly PosterBox[]
  ): ((point: Point | undefined) => Point) =>
  (point) => {
    const index = point ? before.findIndex((box) => isAt(box, point)) : -1;
    const [was, now] = [before[index], after[index]];
    return was && now ? [now.x - was.x, now.y - was.y] : [0, 0];
  };

/** Whether a line runs only across and down, however often it turns. */
const isSquare = (line: readonly Point[]): boolean =>
  line.every(([x, y], index) => {
    const [lastX, lastY] = line[index - 1] ?? [x, y];
    return Math.abs(x - lastX) < EVEN || Math.abs(y - lastY) < EVEN;
  });

/**
 * A line whose first point goes along by `by`. An elbow keeps its right
 * angles: the points straight ahead of the first move with it across that
 * stretch, up to its middle, as the rest belongs to its other end. A curve
 * bends after it over a short length. `shape` is the line as it was drawn,
 * which says what is straight ahead even where its pieces have shrunk.
 */
const followed = (
  line: readonly Point[],
  by: Point,
  shape: readonly Point[] = line
): Point[] => {
  const [first] = shape;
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
    const [x, y] = shape[index] ?? point;
    stillX &&= Math.abs(x - first[0]) < AT_BOX;
    stillY &&= Math.abs(y - first[1]) < AT_BOX;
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
  const foot = plus(end, by);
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
  const from = plus(first, start);
  const to = plus(last, end);
  if (!isSquare(line) || isSquare([from, to])) {
    return [from, to];
  }
  const down = Math.abs(first[0] - last[0]) < EVEN;
  return down
    ? elbow(from, to, "y", (from[1] + to[1]) / 2)
    : elbow(from, to, "x", (from[0] + to[0]) / 2);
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
    return withEnds(
      line,
      missed(was[0], line[0]),
      missed(was.at(-1), line.at(-1))
    );
  });
  // A line down that went aside as a whole, or the piece down of an elbow
  // between two columns, takes along what branches off it.
  const aside = before.flatMap((line, index) => {
    if (line.length !== 2 && line.length !== WHOLE_ELBOW) {
      return [];
    }
    const at = line.length === WHOLE_ELBOW ? 1 : 0;
    const [top, foot] = line.slice(at);
    const now = met[index]?.[at];
    return top && foot && now && now[0] !== top[0]
      ? [{ by: now[0] - top[0], foot, index, top }]
      : [];
  });
  return aside.length === 0
    ? met
    : met.map((line, index) => {
        /** How far aside what the end at `place` branches off has gone. */
        const reached = (place: number): Point | undefined => {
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
          return from ? [from.by, 0] : undefined;
        };
        const was = before[index];
        return withEnds(
          line,
          reached(0),
          reached(line.length - 1),
          was?.length === line.length ? was : line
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
  halves: ReadonlyMap<string, number>,
  links: readonly Link[],
  piled: ReadonlySet<string>,
  /** The boxes already moved across the sheet, by where the drawing begins: other places share it. */
  movedAcross: Map<number, readonly PosterBox[]>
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
  const aside =
    movedAcross.get(left) ??
    stepAside(layout.boxes, layout.boxes, "x", cutDown, sizes, links);
  movedAcross.set(left, aside);
  return stepAside(
    layout.boxes,
    aside,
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
  boxes: PosterBox[],
  links: readonly Link[]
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
  const meanMove = (persons: readonly string[]): Point =>
    meanOf(persons.map((id) => moveOf.get(id) ?? [0, 0]));
  const linked = new Map(links.map((link) => [link.place, link]));
  /** The line at `place` of all lines; one that ends at no box goes with those it meets. */
  const follow = (
    line: Point[],
    place: number,
    from: readonly string[] = []
  ): Point[] => {
    const link = linked.get(place);
    return link
      ? lineOf(link, layout.boxes, boxes)
      : goneAlong(
          line,
          from.length > 0 ? meanMove(from) : boxMove(line[0]),
          boxMove(line.at(-1))
        );
  };
  const lines = joined(
    layout.lines,
    layout.lines.map((line, index) =>
      follow(line, index, layout.lineFrom?.[index])
    )
  );
  /** How far the line that the year of a wedding stands at has gone. */
  const yearMove = ({ first, second, x, y }: Couple): Point => {
    if (layout.lineFrom) {
      return meanMove([first, second]);
    }
    const index = layout.lines.findIndex(
      (line) => pieceAt(line, [x, y]) !== undefined
    );
    return moveOn([x, y], layout.lines[index] ?? [], lines[index] ?? []);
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
      const [byX, byY] = yearMove(before);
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
      follow(line, layout.lines.length + index, layout.halfFrom?.[index])
    ),
    lines,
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

/** Where the drawing fills the sheet one way, most places are the same. */
const isSamePlace = (a: FoldFit, b: FoldFit): boolean =>
  Math.abs(a.left - b.left) < EVEN && Math.abs(a.top - b.top) < EVEN;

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
    .map((place) => place.fit)
    .filter(
      (place, index, all) =>
        all.findIndex((each) => isSamePlace(each, place)) === index
    )
    .slice(0, MOST_PLACES);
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
  const movedAcross = new Map<number, readonly PosterBox[]>();
  let best = { boxes: [...layout.boxes], crossed: Infinity, place: fit };
  for (const place of placesFor(layout, fit)) {
    const boxes = [
      ...boxesAside(layout, place, halves, links, piled, movedAcross),
    ];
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
    layout: withBoxes(layout, best.place, text, best.boxes, links),
  };
};
