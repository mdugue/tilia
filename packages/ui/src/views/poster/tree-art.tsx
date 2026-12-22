import type { NameStyle } from "@urahn/core";
import { useId, useMemo } from "react";

import { FaceArt } from "../../components/face-art";
import type { FaceFrame } from "../../lib/face-frame";
import type { ArtWords } from "./art-words";
import { hueOf, inkOn, mix, pairHue, OTHER, inked } from "./colours";
import {
  BOX_PAD as PAD,
  BOX_WIDTH,
  boxName,
  COUPLE_SIZE,
  NAME_LEADING,
  NAME_ROOM,
  partnerMark,
  PARTNER_SIZE,
  PARTNER_YEARS_SIZE,
  PORTRAIT_ROOM,
  PORTRAIT_SIZE,
  ROW_FONT,
  ROW_SPACING,
  YEARS_SIZE,
} from "./layout";
import type {
  Band,
  BoxStyle,
  Couple,
  PosterBox,
  PosterLayout,
  RowLabel,
} from "./layout";
import { fittedSize } from "./metrics";
import type { Measure } from "./metrics";
import { NAME_SIZE } from "./paper";
import { personMark } from "./pick";
import type { PaperColours } from "./ring-art";

/** The colours a tree is drawn in: the paper's, with its lines. */
export interface TreeColours extends PaperColours {
  /** Lines between the boxes, and the ring around the person. */
  line: string;
  /** The edge of a box without a colour of its own. */
  stroke: string;
}

const CORNER = 2.4;
/** How round the bends of a line are, in mm. */
const BEND = 3;
const LINE_WIDTH = 0.45;
/** Generation names set as spaced small capitals, as in a printed book. */
const SMALL_CAPS = { fontVariantCaps: "all-small-caps" } as const;
/** Lines thin out ring by ring away from the person, like branches. */
const LINE_WIDTHS = [0.7, 0.6, 0.5, 0.42, 0.36, 0.32] as const;
/** A line stops this short of a box, so it never quite touches it. */
const LINE_GAP = 1.2;
/** Boxes are looked up in squares this large. */
const CELL = 60;
/** Above the line between two parents, the year they married. */
const COUPLE_LIFT = 1.4;

/** How much of the paper a box of each generation takes in: further out, paler. */
const tintOf = (generation: number): number =>
  0.56 + 0.04 * Math.min(Math.abs(generation), 5);

/** On a tree of everyone no generation is nearer than another: all are as strong as this one. */
const EVEN = 1;
/** A family's line takes this much of the ink: its colour, dark enough to follow. */
const LINE_INK = 0.3;

/** A ringed box's edge takes this much of the paper: its colour, only a little paler. */
const EDGE_PALENESS = 0.2;

/**
 * A box's colour: the person on paper, sides and branches in their colour,
 * the rest paper; pale for a fill, strong for an edge or a mark.
 */
const shadeOf = (
  box: PosterBox,
  colours: TreeColours,
  strong: boolean,
  even: boolean
): string => {
  if (box.role === "root") {
    return colours.box;
  }
  if (box.pair && !colours.tone) {
    return mix(
      pairHue(box.pair, colours.hues),
      colours.box,
      strong ? EDGE_PALENESS : 0.5
    );
  }
  // On a tree of everyone "not recorded" is a colour of the legend too.
  if (box.hue === OTHER && !box.pair && !even) {
    return colours.box;
  }
  const hue = colours.tone ?? hueOf(box.hue, colours.hues);
  return mix(
    hue,
    colours.box,
    strong ? EDGE_PALENESS : tintOf(even ? EVEN : box.generation)
  );
};

/**
 * The box itself: filled with its colour, ringed in it, or left to the
 * names with a short stroke of its colour under them. The person in the
 * middle is ringed twice in every style, like the fan's middle; a box without
 * colour has a hairline.
 */
const boxPaint = (
  box: PosterBox,
  style: BoxStyle,
  colours: TreeColours,
  even: boolean
): { fill: string; edge: string; mark: string | null } => {
  if (box.role === "root") {
    return {
      edge: colours.tone ?? colours.line,
      fill: colours.box,
      mark: null,
    };
  }
  const pale = shadeOf(box, colours, false, even);
  const plain = pale === colours.box;
  if (style === "filled") {
    return { edge: plain ? colours.stroke : "none", fill: pale, mark: null };
  }
  const strong = plain ? colours.stroke : shadeOf(box, colours, true, even);
  if (style === "outlined") {
    return { edge: strong, fill: colours.box, mark: null };
  }
  return { edge: "none", fill: colours.box, mark: plain ? null : strong };
};

/** A person's portrait, round, with a hairline in the box's colour. */
const Portrait = ({
  href,
  frame,
  x,
  y,
  edge,
  line,
}: {
  href: string;
  /** How the picture lies in the circle; without one, cut about its middle. */
  frame?: FaceFrame;
  x: number;
  y: number;
  edge: string;
  /** Width of the hairline around it. */
  line: number;
}) => {
  const clip = useId();
  const radius = PORTRAIT_SIZE / 2;
  return (
    <g pointerEvents="none">
      <clipPath id={clip}>
        <circle cx={x} cy={y} r={radius} />
      </clipPath>
      <FaceArt
        clipPath={`url(#${clip})`}
        frame={frame ?? null}
        href={href}
        size={PORTRAIT_SIZE}
        x={x - radius}
        y={y - radius}
      />
      <circle
        cx={x}
        cy={y}
        fill="none"
        r={radius}
        stroke={edge}
        strokeWidth={line}
      />
    </g>
  );
};

/** The short stroke under a box's names when only the names are drawn, in mm. */
const MARK_WIDTH = 10;

const TreeBox = ({
  box,
  boxStyle,
  colours,
  even,
  measure,
  nameStyle,
  words,
}: {
  box: PosterBox;
  boxStyle: BoxStyle;
  colours: TreeColours;
  /** Everyone alike: no one is further out than another. */
  even: boolean;
  measure: Measure;
  nameStyle: NameStyle;
  words: ArtWords;
}) => {
  /** "1878–1941", as printed, or the person's lifespan. */
  const yearsOf = (personId: string, given: string | undefined): string =>
    given ?? words.years(personId);
  const { lines, fontSize } = boxName(
    words.name(box.personId, nameStyle),
    measure
  );
  const { fill, edge, mark: stroke } = boxPaint(box, boxStyle, colours, even);
  const middle = box.x + BOX_WIDTH / 2;
  const ink = inkOn(fill, colours.ink, colours.box);
  const quiet = mix(ink, fill, 0.35);
  const top = box.y + (box.portrait ? PORTRAIT_ROOM : 0);
  const nameTop = top + PAD + NAME_SIZE;
  const datesY = nameTop + (lines.length - 1) * (fontSize * NAME_LEADING) + 4.4;
  const bare = boxStyle === "text" && box.role !== "root";
  return (
    <g {...personMark(box.personId, box.hue)}>
      <rect
        fill={fill}
        fillOpacity={bare ? 0 : 1}
        height={box.height}
        rx={CORNER}
        stroke={edge}
        strokeWidth={inked(
          box.role === "root" || boxStyle === "outlined" ? 0.5 : 0.3,
          colours
        )}
        width={BOX_WIDTH}
        x={box.x}
        y={box.y}
      />
      {box.role === "root" ? (
        <rect
          fill="none"
          height={box.height - 1.6}
          pointerEvents="none"
          rx={CORNER - 0.6}
          stroke={colours.tone ?? colours.line}
          strokeWidth={inked(0.18, colours)}
          width={BOX_WIDTH - 1.6}
          x={box.x + 0.8}
          y={box.y + 0.8}
        />
      ) : null}
      {box.portrait ? (
        <Portrait
          edge={stroke ?? (edge === "none" ? quiet : edge)}
          frame={box.portraitFrame}
          href={box.portrait}
          line={inked(0.3, colours)}
          x={middle}
          y={box.y + PAD + PORTRAIT_SIZE / 2}
        />
      ) : null}
      {stroke ? (
        <line
          stroke={stroke}
          strokeLinecap="round"
          strokeWidth={0.8}
          x1={middle - MARK_WIDTH / 2}
          x2={middle + MARK_WIDTH / 2}
          y1={top + 0.8}
          y2={top + 0.8}
        />
      ) : null}
      <text
        fill={ink}
        fontSize={fontSize}
        fontWeight={600}
        textAnchor="middle"
        x={middle}
        y={nameTop}
      >
        {lines.map((line, index) => (
          <tspan
            dy={index === 0 ? 0 : fontSize * NAME_LEADING}
            key={line}
            x={middle}
          >
            {line}
          </tspan>
        ))}
      </text>
      <text
        fill={quiet}
        fontSize={YEARS_SIZE}
        textAnchor="middle"
        x={middle}
        y={datesY}
      >
        {yearsOf(box.personId, box.years)}
      </text>
      {box.from === null ? null : (
        <text
          fill={quiet}
          fontSize={2.6}
          textAnchor="end"
          x={box.x + BOX_WIDTH - PAD}
          y={box.y + box.height - PAD}
        >
          {`∞${box.from}`}
        </text>
      )}
      {box.partners.length > 0 ? (
        <line
          stroke={mix(ink, fill, 0.8)}
          strokeWidth={inked(0.2, colours)}
          x1={box.x + PAD * 2}
          x2={box.x + BOX_WIDTH - PAD * 2}
          y1={datesY + 2.6}
          y2={datesY + 2.6}
        />
      ) : null}
      {box.partners.map((partnerId, index) => {
        const name = words.name(partnerId, "short");
        // Children with several partners: each partner gets a number, and
        // each child the number of the one it is from.
        const mark = partnerMark(index, box.partners.length);
        return (
          <text
            fill={ink}
            fontSize={fittedSize(
              `${mark}${name}`,
              PARTNER_SIZE,
              NAME_ROOM,
              measure
            )}
            key={partnerId}
            textAnchor="middle"
            x={middle}
            y={datesY + 6.5 + index * 8}
          >
            <tspan fill={quiet}>{mark}</tspan>
            {name}
            <tspan
              dy={3.3}
              fill={quiet}
              fontSize={PARTNER_YEARS_SIZE}
              x={middle}
            >
              {yearsOf(partnerId, box.partnerYears?.[index])}
            </tspan>
          </text>
        );
      })}
    </g>
  );
};

/** A polyline with its bends rounded off. */
type Point = readonly [number, number];

/** How far a point lies outside a box; 0 on or in it. */
const gapTo = (box: PosterBox, [x, y]: Point): number =>
  Math.hypot(
    Math.max(box.x - x, 0, x - box.x - BOX_WIDTH),
    Math.max(box.y - y, 0, y - box.y - box.height)
  );

/** The box a point lies on, in or close to, found through a grid. */
const boxNear = (boxes: readonly PosterBox[]) => {
  const grid = new Map<string, PosterBox[]>();
  for (const box of boxes) {
    const right = Math.floor((box.x + BOX_WIDTH + LINE_GAP) / CELL);
    const bottom = Math.floor((box.y + box.height + LINE_GAP) / CELL);
    for (let cx = Math.floor((box.x - LINE_GAP) / CELL); cx <= right; cx += 1) {
      for (
        let cy = Math.floor((box.y - LINE_GAP) / CELL);
        cy <= bottom;
        cy += 1
      ) {
        const key = `${cx}:${cy}`;
        grid.set(key, [...(grid.get(key) ?? []), box]);
      }
    }
  }
  return (point: Point) =>
    (
      grid.get(
        `${Math.floor(point[0] / CELL)}:${Math.floor(point[1] / CELL)}`
      ) ?? []
    ).find((box) => gapTo(box, point) < LINE_GAP);
};

/** Halvings to find where a piece comes clear of a box. */
const SEARCH_STEPS = 16;

/**
 * A line that starts on, in or close to a box starts where it is first a
 * full gap away from it, so it never quite touches the box.
 */
const clearStart = (
  line: readonly Point[],
  near: (point: Point) => PosterBox | undefined
): Point[] => {
  const [first] = line;
  const box = first ? near(first) : undefined;
  if (!(first && box)) {
    return [...line];
  }
  const index = line.findIndex((point) => gapTo(box, point) >= LINE_GAP);
  const outside = line[index];
  if (index < 1 || !outside) {
    return [...line];
  }
  // Somewhere on the piece before the first point clear of the box.
  let inside = line[index - 1] ?? first;
  let clear = outside;
  for (let step = 0; step < SEARCH_STEPS; step += 1) {
    const middle: Point = [
      (inside[0] + clear[0]) / 2,
      (inside[1] + clear[1]) / 2,
    ];
    if (gapTo(box, middle) >= LINE_GAP) {
      clear = middle;
    } else {
      inside = middle;
    }
  }
  return [clear, ...line.slice(index)];
};

/** A line drawn: its points, and how far from the person it reaches. */
interface ClearLine {
  points: Point[];
  /** The generation furthest out among the boxes it joins; 0 for none. */
  depth: number;
}

/** Lines whose ends lie on a box stop just short of it, with a round end. */
export const clearOfBoxes = (
  lines: readonly (readonly Point[])[],
  boxes: readonly PosterBox[]
): ClearLine[] => {
  const find = boxNear(boxes);
  const depthAt = (point: Point | undefined) =>
    Math.abs((point && find(point)?.generation) ?? 0);
  return lines.map((line) => ({
    depth: Math.max(depthAt(line[0]), depthAt(line.at(-1))),
    points: clearStart(clearStart(line, find).toReversed(), find).toReversed(),
  }));
};

/** How strong a line is drawn, thinner further out. */
const widthOf = (depth: number): number =>
  LINE_WIDTHS[Math.min(depth, LINE_WIDTHS.length) - 1] ?? LINE_WIDTH;

export const bentPath = (points: readonly (readonly [number, number])[]) => {
  const [first, ...rest] = points;
  if (!first) {
    return "";
  }
  let path = `M${first[0]} ${first[1]}`;
  for (const [index, [x, y]] of rest.entries()) {
    const before = points[index] ?? first;
    const after = rest[index + 1];
    if (!after) {
      path += ` L${x} ${y}`;
      break;
    }
    const inLength = Math.hypot(x - before[0], y - before[1]);
    const outLength = Math.hypot(after[0] - x, after[1] - y);
    const radius = Math.min(BEND, inLength / 2, outLength / 2);
    if (radius <= 0) {
      continue;
    }
    const startX = x - ((x - before[0]) / inLength) * radius;
    const startY = y - ((y - before[1]) / inLength) * radius;
    const endX = x + ((after[0] - x) / outLength) * radius;
    const endY = y + ((after[1] - y) / outLength) * radius;
    path += ` L${startX} ${startY} Q${x} ${y} ${endX} ${endY}`;
  }
  return path;
};

/** A line of a tree: its path, how strong it is, and the family whose colour it has. */
interface TreeLine {
  path: string;
  width: number;
  hue: number | null;
}

const isSamePoint = (a: Point, b: Point): boolean =>
  Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01;

/** The point `by` mm from `from` on the way to `to`, or `to` where that is nearer. */
const onTheWay = (from: Point, to: Point, by: number): Point => {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const share = length > by ? by / length : 1;
  return [
    from[0] + (to[0] - from[0]) * share,
    from[1] + (to[1] - from[1]) * share,
  ];
};

/** What is left of `line` after the stretch it shares with `other`, from its last bend on. */
const apartFrom = (line: Point[], other: readonly Point[]): Point[] => {
  const index = line.findIndex((point, at) => {
    const there = other[at];
    return !(there && isSamePoint(point, there));
  });
  const point = line[index];
  const before = line[index - 1];
  const there = other[index];
  if (!(point && before && there)) {
    return line;
  }
  const length = Math.hypot(there[0] - before[0], there[1] - before[1]);
  if (isSamePoint(onTheWay(before, point, length), there)) {
    // The other turns off in a bend, which leaves the corner to this one.
    return [onTheWay(there, before, BEND), ...line.slice(index)];
  }
  const own = Math.hypot(point[0] - before[0], point[1] - before[1]);
  const turns = isSamePoint(onTheWay(before, there, own), point) ? 1 : 0;
  const corner = line[index - 1 + turns] ?? point;
  const from = line[index - 2 + turns];
  return from
    ? [onTheWay(corner, from, 2 * BEND), ...line.slice(index - 1 + turns)]
    : line;
};

const lengthOf = (line: readonly Point[]): number => {
  let length = 0;
  for (const [index, [x, y]] of line.entries()) {
    const [fromX, fromY] = line[index - 1] ?? [x, y];
    length += Math.hypot(x - fromX, y - fromY);
  }
  return length;
};

/** The lines of a tree of everyone: what a couple's children share is drawn once, or it would look bolder. */
const familyLines = (
  lines: readonly ClearLine[],
  hues: readonly number[]
): TreeLine[] => {
  const byStart = new Map<string, Point[][]>();
  return lines.map(({ points }, index) => {
    const start = points[0]?.map((at) => at.toFixed(2)).join(" ") ?? "";
    const before = byStart.get(start) ?? [];
    byStart.set(start, [...before, points]);
    let left = points;
    for (const other of before) {
      const rest = apartFrom(points, other);
      if (lengthOf(rest) < lengthOf(left)) {
        left = rest;
      }
    }
    return {
      hue: hues[index] ?? null,
      path: bentPath(left),
      width: LINE_WIDTH,
    };
  });
};

/** Lines as they are drawn, each once. */
const treeLines = (
  lines: readonly Point[][],
  boxes: readonly PosterBox[],
  hues: readonly number[] | undefined
): TreeLine[] => {
  const clear = clearOfBoxes(lines, boxes);
  const drawn = hues
    ? familyLines(clear, hues)
    : clear.map(({ depth, points }) => ({
        hue: null,
        path: bentPath(points),
        width: widthOf(depth),
      }));
  return [...new Map(drawn.map((line) => [line.path, line])).values()];
};

const CoupleYear = ({
  couple,
  colours,
}: {
  couple: Couple;
  colours: TreeColours;
}) => (
  <text
    fill={colours.muted}
    fontSize={COUPLE_SIZE}
    paintOrder="stroke"
    pointerEvents="none"
    stroke={colours.background}
    strokeWidth={0.8}
    textAnchor="middle"
    x={couple.x}
    y={couple.y - COUPLE_LIFT}
  >
    {couple.text}
  </text>
);

const Row = ({ row, colours }: { row: RowLabel; colours: TreeColours }) => (
  <text
    dominantBaseline="central"
    fill={colours.muted}
    fontSize={ROW_FONT}
    letterSpacing={ROW_SPACING}
    pointerEvents="none"
    style={SMALL_CAPS}
    textAnchor={row.x === undefined ? "start" : "middle"}
    x={row.x ?? 0}
    y={row.y}
  >
    {row.label}
  </text>
);

/**
 * A tree of boxes: the lines first, bent round at their corners, then the
 * years couples married, the boxes and the generations' names.
 */
/** A band takes this much of the paper: the ink only breathed on it. */
const BAND_PALENESS = 0.955;

/** Half a ring, above the person for ancestors, below for descendants. */
const ringPath = (band: Extract<Band, { kind: "ring" }>): string => {
  const { x, y, inner, outer, up } = band;
  const out = up ? 1 : 0;
  const back = up ? 0 : 1;
  return [
    `M${x - outer} ${y}`,
    `A${outer} ${outer} 0 0 ${out} ${x + outer} ${y}`,
    `L${x + inner} ${y}`,
    `A${inner} ${inner} 0 0 ${back} ${x - inner} ${y}`,
    "Z",
  ].join(" ");
};

const BandArt = ({ band, fill }: { band: Band; fill: string }) =>
  band.kind === "ring" ? (
    <path d={ringPath(band)} fill={fill} />
  ) : (
    <rect
      fill={fill}
      height={band.bottom - band.top}
      rx={CORNER}
      width={band.right - band.left}
      x={band.left}
      y={band.top}
    />
  );

/** The dashes of a line to a half-sibling, in mm. */
const HALF_DASH = "1.2 1";

export const TreeArt = ({
  layout,
  colours,
  measure,
  nameStyle,
  boxStyle,
  bands,
  words,
}: {
  boxStyle: BoxStyle;
  bands: boolean;
  layout: PosterLayout;
  colours: TreeColours;
  measure: Measure;
  nameStyle: NameStyle;
  words: ArtWords;
}) => {
  const { lineHues } = layout;
  const lines = useMemo(
    () => treeLines(layout.lines, layout.boxes, lineHues),
    [layout.lines, layout.boxes, lineHues]
  );
  /** A family's line in its colour, so it can be followed where lines cross. */
  const strokeOf = (hue: number | null): string =>
    hue === null || hue === OTHER
      ? colours.line
      : mix(colours.tone ?? hueOf(hue, colours.hues), colours.ink, LINE_INK);
  const halfPaths = useMemo(
    () =>
      clearOfBoxes(layout.halfLines ?? [], layout.boxes).map((line) =>
        bentPath(line.points)
      ),
    [layout.halfLines, layout.boxes]
  );
  const bandFill = mix(colours.ink, colours.box, BAND_PALENESS);
  return (
    <g>
      {bands
        ? layout.bands?.map((band) => (
            <BandArt
              band={band}
              fill={bandFill}
              key={
                band.kind === "ring"
                  ? `${band.inner}:${band.up}`
                  : `${band.left}:${band.top}`
              }
            />
          ))
        : null}
      {lines.map(({ hue, path, width }) => (
        <path
          d={path}
          fill="none"
          key={path}
          stroke={strokeOf(hue)}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={inked(width, colours)}
        />
      ))}
      {halfPaths.map((path) => (
        <path
          d={path}
          fill="none"
          key={path}
          stroke={colours.line}
          strokeDasharray={HALF_DASH}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={inked(LINE_WIDTH, colours)}
        />
      ))}
      {layout.couples?.map((couple) => (
        <CoupleYear
          colours={colours}
          couple={couple}
          key={`${couple.first}:${couple.second}:${couple.x}`}
        />
      ))}
      {layout.boxes.map((box) => (
        <TreeBox
          box={box}
          boxStyle={boxStyle}
          colours={colours}
          even={layout.lineHues !== undefined}
          key={box.key}
          measure={measure}
          nameStyle={nameStyle}
          words={words}
        />
      ))}
      {layout.rows?.map((row) => (
        <Row colours={colours} key={`${row.label}:${row.y}`} row={row} />
      ))}
    </g>
  );
};
