/** @jsxImportSource ./draw */
import { hueOf, inkOn, mix, pairHue } from "./colours";
import type { Hues } from "./colours";
import { partnerMark } from "./layout";
import { personMark } from "./pick";
import { nameMiddle, point, roundedSectorPath, YEARS_SIZE } from "./rings";
import type { RingSegment } from "./rings";

/** The colours of the paper a round chart is printed on. */
export interface PaperColours {
  background: string;
  box: string;
  ink: string;
  muted: string;
  /** The colour of each group. */
  hues: Hues;
  /** The one colour, in shades: strong in the middle, paler ring by ring. */
  tone: string | null;
  /** The white between fields, in the drawing's millimetres; 0.5 if not given. */
  gap?: number;
  /** How round the corners of a field are, in the drawing's millimetres. */
  corner?: number;
  /** The thinnest line that still prints, in the drawing's millimetres. */
  thin?: number;
}

/** What a field's colour goes by. */
type Tinted = Pick<
  RingSegment,
  "depth" | "hue" | "married" | "pair" | "strong"
>;

/** How much of the paper the middle takes in; each ring takes in a little more. */
const TINT_BASE = 0.42;
/** The most of the paper a ring takes in, reached at the deepest that still pales. */
const TINT_PALEST = 0.7;
const DEEPEST_TINT = 5;

/** In one colour, how much of the paper the first ring takes in. */
const MONO_FIRST = 0.06;
/**
 * The most of the paper any ring takes in: the fading nears it ring by ring
 * but never reaches it, so even the outer rings of a deep stem keep their
 * colour and never turn white.
 */
const MONO_PALEST = 0.58;
/** Rings over which the fading covers about two thirds of its way. */
const MONO_REACH = 3;
/** Who married in stands this much paler than their ring. */
const MONO_MARRIED = 0.12;
/** Who stands out keeps this share of the fading, so the crown still shows. */
const MONO_STRONG = 0.75;

/**
 * One colour like a crown seen from above: strong in the middle, paler ring
 * by ring outwards, quickly at first and then less, so a stem of three
 * generations and one of twelve both fade and neither turns white; who
 * stands out keeps more of the colour.
 */
const monoFill = (segment: Tinted, hue: string, box: string): string => {
  const rings = Math.max(0, segment.depth - 1);
  const fade = 1 - Math.exp(-rings / MONO_REACH);
  const ring = MONO_FIRST + (MONO_PALEST - MONO_FIRST) * fade;
  const share = ring + (segment.married ? MONO_MARRIED : 0);
  return mix(hue, box, segment.strong ? share * MONO_STRONG : share);
};

/** A parent's field: the blend of the two sides it stands over, a little stronger than their own rings. */
const PAIR_PALENESS = 0.45;

/**
 * Who married in: clearly paler than even the palest ring, so a partner never
 * looks like one of the brothers and sisters beside them, yet with colour
 * enough left to show in print.
 */
const MARRIED_PALENESS = TINT_PALEST + 0.16;

/** Strong for the persons that stand out, pale for who married in. */
export const fillOf = (segment: Tinted, colours: PaperColours): string => {
  const hue = hueOf(segment.hue, colours.hues);
  if (colours.tone) {
    return monoFill(segment, hue, colours.box);
  }
  if (segment.pair) {
    return mix(pairHue(segment.pair, colours.hues), colours.box, PAIR_PALENESS);
  }
  if (segment.strong) {
    return mix(hue, colours.box, 0.15);
  }
  if (segment.married) {
    return mix(hue, colours.box, MARRIED_PALENESS);
  }
  const fade = Math.min(segment.depth, DEEPEST_TINT) / DEEPEST_TINT;
  return mix(hue, colours.box, TINT_BASE + (TINT_PALEST - TINT_BASE) * fade);
};

/** How much of a field shows when others are marked and it is not. */
export const FAINT = 0.28;

export const RingField = ({
  segment,
  colours,
  faint = false,
}: {
  segment: RingSegment;
  colours: PaperColours;
  faint?: boolean;
}) => {
  const { corner } = colours;
  const path = corner
    ? roundedSectorPath(segment.sector, corner)
    : segment.path;
  return (
    <path
      {...personMark(segment.personId, segment.hue)}
      d={path}
      stroke={colours.background}
      strokeLinejoin="round"
      strokeWidth={colours.gap ?? 0.5}
      fill={fillOf(segment, colours)}
      opacity={faint ? FAINT : undefined}
    />
  );
};

/** The widest a name's arc turns to either side of its middle. */
const MOST_HALF = Math.PI / 2;

/**
 * The arc a line of text runs on, `half` to either side of `middle`, read
 * left to right: clockwise over the top, the other way round underneath,
 * so it never stands on its head.
 */
export const textArc = (
  cx: number,
  cy: number,
  radius: number,
  middle: number,
  half: number
): string => {
  const below = Math.sin(middle) > 0;
  const turn = below ? -half : half;
  const [x0, y0] = point(cx, cy, radius, middle - turn);
  const [x1, y1] = point(cx, cy, radius, middle + turn);
  const large = 2 * half > Math.PI ? 1 : 0;
  return `M${x0.toFixed(2)},${y0.toFixed(2)}A${radius.toFixed(2)},${radius.toFixed(2)} 0 ${large} ${below ? 0 : 1} ${x1.toFixed(2)},${y1.toFixed(2)}`;
};

/** Places of names, to a hundredth of a millimetre: a long number is only a larger file. */
const rounded = (value: number): number => Number(value.toFixed(2));

/** The arc of a name in its field. */
const arcFor = ({ sector }: RingSegment, radius: number): string =>
  textArc(
    sector.cx,
    sector.cy,
    radius,
    nameMiddle(sector),
    // A field all the way round would start and end its arc on one point,
    // which draws nothing: the name keeps to the half around its middle.
    Math.min((sector.to - sector.from) / 2, MOST_HALF)
  );

/** A name along its ring, each line bent on its own arc. */
const CurvedName = ({
  segment,
  rows,
  ink,
  faint,
}: {
  segment: RingSegment;
  rows: { line: string; small: boolean }[];
  ink: string;
  faint: boolean;
}) => {
  const { inner, outer } = segment.sector;
  const middle = (inner + outer) / 2;
  // Lines further down in the block lie nearer the middle above the
  // centre, further out below it, where the text is turned round.
  const inward = Math.sin(nameMiddle(segment.sector)) > 0 ? 1 : -1;
  return (
    <g opacity={faint ? FAINT : undefined}>
      {rows.map((row, index) => {
        const radius =
          middle + inward * (segment.offsets[index] ?? 0) * segment.fontSize;
        return (
          <text
            along={arcFor(segment, radius)}
            dominantBaseline="central"
            fill={ink}
            fillOpacity={row.small ? 0.75 : undefined}
            fontSize={
              row.small ? segment.fontSize * YEARS_SIZE : segment.fontSize
            }
            fontWeight={segment.strong && !row.small ? 600 : 400}
            textAnchor="middle"
          >
            {row.line}
          </text>
        );
      })}
    </g>
  );
};

export const RingName = ({
  segment,
  colours,
  faint = false,
  curved = false,
}: {
  segment: RingSegment;
  colours: PaperColours;
  faint?: boolean;
  /** Names along a ring follow its curve, as on a printed fan chart. */
  curved?: boolean;
}) => {
  if (segment.lines.length === 0) {
    return null;
  }
  const ink = inkOn(fillOf(segment, colours), colours.ink, colours.box);
  const x = rounded(segment.x);
  const y = rounded(segment.y);
  const rows = [
    ...segment.lines.map((line) => ({ line, small: false })),
    ...(segment.years ? [{ line: segment.years, small: true }] : []),
  ];
  if (curved && segment.along) {
    return <CurvedName faint={faint} ink={ink} rows={rows} segment={segment} />;
  }
  return (
    <text
      dominantBaseline="central"
      fill={ink}
      fontSize={segment.fontSize}
      fontWeight={segment.strong ? 600 : 400}
      opacity={faint ? FAINT : undefined}
      textAnchor="middle"
      transform={`rotate(${segment.rotate.toFixed(1)} ${x} ${y})`}
    >
      {rows.map((row, index) => (
        <tspan
          fillOpacity={row.small ? 0.75 : undefined}
          fontSize={row.small ? `${YEARS_SIZE}em` : undefined}
          x={x}
          y={rounded(
            segment.y + (segment.offsets[index] ?? 0) * segment.fontSize
          )}
        >
          {row.line}
        </tspan>
      ))}
    </text>
  );
};

const LINE_HEIGHT = 1.15;

/** A line of the text in a disc. */
interface DiscRow {
  text: string;
  bold: boolean;
  small?: boolean;
  /** Someone else than the disc is about: a press on their name picks them. */
  personId?: string | null;
}

/** The row that names a partner in a disc, if there is one. */
export const partnerRow = (
  name: string | null | undefined,
  personId: string | null | undefined,
  small = false
): DiscRow[] =>
  name
    ? [{ bold: false, personId, small, text: `${partnerMark(0, 1)}${name}` }]
    : [];

/** Lines of text in the middle disc of a fan. */
export const DiscText = ({
  x,
  y,
  rows,
  fontSize,
  fill,
}: {
  x: number;
  y: number;
  rows: DiscRow[];
  fontSize: number;
  fill: string;
}) => {
  const top = y - ((rows.length - 1) / 2) * fontSize * LINE_HEIGHT;
  return (
    <g>
      {rows.map((row, index) => (
        <text
          {...(row.personId ? personMark(row.personId) : {})}
          dominantBaseline="central"
          fill={fill}
          fontSize={row.small ? fontSize * 0.8 : fontSize}
          fontWeight={row.bold ? 600 : 400}
          textAnchor="middle"
          x={x}
          y={top + index * fontSize * LINE_HEIGHT}
        >
          {row.text}
        </text>
      ))}
    </g>
  );
};
