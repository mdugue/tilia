import type { NameStyle } from "@urahn/core";
import { useMemo } from "react";

import { useLabels } from "../../lib/labels";
import { blend, hueOf, inkOn, mix, OTHER } from "./colours";
import {
  BOX_PAD as PAD,
  BOX_WIDTH,
  boxName,
  NAME_ROOM,
  ROW_FONT,
} from "./layout";
import type { Couple, PosterBox, PosterLayout, RowLabel } from "./layout";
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

const NAME_LINE = 1.2;
const YEARS_SIZE = 2.8;
const PARTNER_SIZE = 2.7;
const PARTNER_YEARS_SIZE = 2.4;
const NOTE_SIZE = 2.5;
const CORNER = 2.4;
/** How round the bends of a line are, in mm. */
const BEND = 3;
const LINE_WIDTH = 0.45;
const COUPLE_SIZE = 2.6;
/** Above the line between two parents, the year they married. */
const COUPLE_LIFT = 1.4;

/** How much of the paper a box of each generation takes in: further out, paler. */
const tint = (generation: number): number =>
  0.58 + 0.05 * Math.min(Math.abs(generation), 5);

/** A box's fill: the person strong, sides and branches in their colour, the rest paper. */
const fillOf = (box: PosterBox, colours: TreeColours): string => {
  if (box.role === "root") {
    return colours.box;
  }
  if (box.pair && !colours.tone) {
    const [first, second] = box.pair;
    return mix(
      blend(hueOf(first, colours.hues), hueOf(second, colours.hues)),
      colours.box,
      0.5
    );
  }
  if (box.hue === OTHER && !box.pair) {
    return colours.box;
  }
  const hue = colours.tone ?? hueOf(box.hue, colours.hues);
  return mix(hue, colours.box, tint(box.generation));
};

/** The person in the middle is ringed twice, like the fan's middle; a box without colour has a hairline. */
const edgeOf = (
  box: PosterBox,
  plain: boolean,
  colours: TreeColours
): string => {
  if (box.role === "root") {
    return colours.tone ?? colours.line;
  }
  return plain ? colours.stroke : "none";
};

/** "1878–1941", as printed, or the person's lifespan. */
const useYears = () => {
  const labels = useLabels();
  return (personId: string, given: string | undefined): string =>
    given ?? labels.lifespan(personId);
};

const TreeBox = ({
  box,
  colours,
  measure,
  nameStyle,
}: {
  box: PosterBox;
  colours: TreeColours;
  measure: Measure;
  nameStyle: NameStyle;
}) => {
  const labels = useLabels();
  const yearsOf = useYears();
  const { lines, fontSize } = boxName(
    labels.person(box.personId, nameStyle),
    measure
  );
  const fill = fillOf(box, colours);
  const ink = inkOn(fill, colours.ink, colours.box);
  const quiet = mix(ink, fill, 0.35);
  const middle = box.x + BOX_WIDTH / 2;
  // Children with several partners: each partner gets a number, and each
  // child the number of the one it is from.
  const numbered = box.partners.length > 1;
  const nameTop = box.y + PAD + NAME_SIZE;
  const datesY = nameTop + (lines.length - 1) * (fontSize * NAME_LINE) + 4.4;
  const plain = fill === colours.box;
  return (
    <g {...personMark(box.personId, box.hue)}>
      <rect
        fill={fill}
        height={box.height}
        rx={CORNER}
        stroke={edgeOf(box, plain, colours)}
        strokeWidth={box.role === "root" ? 0.5 : 0.3}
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
          strokeWidth={0.18}
          width={BOX_WIDTH - 1.6}
          x={box.x + 0.8}
          y={box.y + 0.8}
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
            dy={index === 0 ? 0 : fontSize * NAME_LINE}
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
          strokeWidth={0.2}
          x1={box.x + PAD * 2}
          x2={box.x + BOX_WIDTH - PAD * 2}
          y1={datesY + 2.6}
          y2={datesY + 2.6}
        />
      ) : null}
      {box.partners.map((partnerId, index) => {
        const name = labels.person(partnerId, "short");
        const mark = numbered ? `∞${index + 1} ` : "∞ ";
        return (
          <text
            fill={ink}
            fontSize={Math.min(
              PARTNER_SIZE,
              NAME_ROOM / Math.max(measure(`${mark}${name}`), 1)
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
      {box.note ? (
        <text
          fill={quiet}
          fontSize={Math.min(
            NOTE_SIZE,
            NAME_ROOM / Math.max(measure(box.note), 1)
          )}
          fontStyle="italic"
          textAnchor="middle"
          x={middle}
          y={box.y + box.height - 2.6}
        >
          {box.note}
        </text>
      ) : null}
    </g>
  );
};

/** A polyline with its bends rounded off. */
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
    pointerEvents="none"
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
/** The dashes of a line to a half-sibling, in mm. */
const HALF_DASH = "1.2 1";

export const TreeArt = ({
  layout,
  colours,
  measure,
  nameStyle,
}: {
  layout: PosterLayout;
  colours: TreeColours;
  measure: Measure;
  nameStyle: NameStyle;
}) => {
  const paths = useMemo(
    () => [...new Set(layout.lines.map((line) => bentPath(line)))],
    [layout.lines]
  );
  return (
    <g>
      {paths.map((path) => (
        <path
          d={path}
          fill="none"
          key={path}
          stroke={colours.line}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={LINE_WIDTH}
        />
      ))}
      {layout.halfLines?.map((line) => (
        <path
          d={bentPath(line)}
          fill="none"
          key={bentPath(line)}
          stroke={colours.line}
          strokeDasharray={HALF_DASH}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={LINE_WIDTH}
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
          colours={colours}
          key={box.key}
          measure={measure}
          nameStyle={nameStyle}
        />
      ))}
      {layout.rows?.map((row) => (
        <Row colours={colours} key={row.label} row={row} />
      ))}
    </g>
  );
};
