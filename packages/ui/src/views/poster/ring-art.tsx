import { hueOf, inkOn, mix } from "./colours";
import type { Hues } from "./colours";
import { personMark } from "./pick";
import { YEARS_SIZE } from "./rings";
import type { RingSegment } from "./rings";

/** The colours of the paper a round chart is printed on. */
export interface PaperColours {
  background: string;
  box: string;
  ink: string;
  muted: string;
  /** The colour of each group. */
  hues: Hues;
  /** One colour in shades: strong in the middle, paler ring by ring. */
  mono?: boolean;
}

const DEEPEST_TINT = 5;

/** In one colour, the first ring is nearly the colour itself and each further one this much paler. */
const MONO_FIRST = 0.06;
const MONO_STEP = 0.17;
const MONO_PALEST = 0.9;
/** Who married in stands this much paler than their ring. */
const MONO_MARRIED = 0.14;
/** Who stands out keeps this share of the fading, so the crown still shows. */
const MONO_STRONG = 0.75;

/**
 * One colour like a crown seen from above: strong in the middle, paler ring
 * by ring outwards; who stands out keeps more of the colour.
 */
const monoFill = (segment: RingSegment, hue: string, box: string): string => {
  const ring = MONO_FIRST + MONO_STEP * Math.max(0, segment.depth - 1);
  const married = segment.married ? MONO_MARRIED : 0;
  const share = Math.min(MONO_PALEST, ring + married);
  return mix(hue, box, segment.strong ? share * MONO_STRONG : share);
};

/** Strong for the persons that stand out, pale for who married in. */
const fillOf = (segment: RingSegment, colours: PaperColours): string => {
  const hue = hueOf(segment.hue, colours.hues);
  if (colours.mono) {
    return monoFill(segment, hue, colours.box);
  }
  if (segment.strong) {
    return mix(hue, colours.box, 0.15);
  }
  if (segment.married) {
    return mix(hue, colours.box, 0.82);
  }
  return mix(
    hue,
    colours.box,
    0.42 + 0.07 * Math.min(segment.depth, DEEPEST_TINT)
  );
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
}) => (
  <path
    {...personMark(segment.personId, segment.hue)}
    d={segment.path}
    fill={fillOf(segment, colours)}
    opacity={faint ? FAINT : undefined}
    stroke={colours.background}
    strokeWidth={0.5}
  />
);

export const RingName = ({
  segment,
  colours,
  faint = false,
}: {
  segment: RingSegment;
  colours: PaperColours;
  faint?: boolean;
}) => {
  if (segment.lines.length === 0) {
    return null;
  }
  const ink = inkOn(fillOf(segment, colours), colours.ink, colours.box);
  const x = segment.x.toFixed(2);
  const y = segment.y.toFixed(2);
  const rows = [
    ...segment.lines.map((line) => ({ line, small: false })),
    ...(segment.years ? [{ line: segment.years, small: true }] : []),
  ];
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
          key={`${index}:${row.line}`}
          x={x}
          y={(
            segment.y +
            (segment.offsets[index] ?? 0) * segment.fontSize
          ).toFixed(2)}
        >
          {row.line}
        </tspan>
      ))}
    </text>
  );
};

const LINE_HEIGHT = 1.15;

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
  /** Each row and whether it is bold. */
  rows: { text: string; bold: boolean; small?: boolean }[];
  fontSize: number;
  fill: string;
}) => {
  const top = y - ((rows.length - 1) / 2) * fontSize * LINE_HEIGHT;
  return (
    <text
      dominantBaseline="central"
      fill={fill}
      fontSize={fontSize}
      textAnchor="middle"
    >
      {rows.map((row, index) => (
        <tspan
          fontSize={row.small ? fontSize * 0.8 : fontSize}
          fontWeight={row.bold ? 600 : 400}
          // Two rows may say the same, so the place makes the key.
          // oxlint-disable-next-line react/no-array-index-key
          key={index}
          x={x}
          y={top + index * fontSize * LINE_HEIGHT}
        >
          {row.text}
        </tspan>
      ))}
    </text>
  );
};
