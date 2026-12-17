import { hueOf, inkOn, mix } from "./colours";
import type { Hues } from "./colours";
import { personMark } from "./pick";
import { roundedSectorPath, YEARS_SIZE } from "./rings";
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
}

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
const monoFill = (segment: RingSegment, hue: string, box: string): string => {
  const rings = Math.max(0, segment.depth - 1);
  const fade = 1 - Math.exp(-rings / MONO_REACH);
  const ring = MONO_FIRST + (MONO_PALEST - MONO_FIRST) * fade;
  const share = ring + (segment.married ? MONO_MARRIED : 0);
  return mix(hue, box, segment.strong ? share * MONO_STRONG : share);
};

/** A parent's field: each half in the colour of the side it stands over, a little stronger than that side's own ring. */
const PAIR_PALENESS = 0.36;

/** Strong for the persons that stand out, pale for who married in. */
const fillOf = (segment: RingSegment, colours: PaperColours): string => {
  const hue = hueOf(segment.hue, colours.hues);
  if (colours.tone) {
    return monoFill(segment, hue, colours.box);
  }
  if (segment.pair) {
    // The name stands on both halves: its ink is judged on the first.
    return mix(
      hueOf(segment.pair[0], colours.hues),
      colours.box,
      PAIR_PALENESS
    );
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

/** The two halves of a parent's field, seamless in the middle; the outline is drawn over them. */
const PairHalves = ({
  segment,
  colours,
  pair: [first, second],
}: {
  segment: RingSegment;
  colours: PaperColours;
  pair: readonly [number, number];
}) => {
  const { sector } = segment;
  const middle = (sector.from + sector.to) / 2;
  const corner = colours.corner ?? 0;
  const halves = [
    {
      ends: { from: true, to: false },
      hue: first,
      part: { ...sector, to: middle },
    },
    {
      ends: { from: false, to: true },
      hue: second,
      part: { ...sector, from: middle },
    },
  ];
  return (
    <>
      {halves.map(({ ends, hue, part }) => (
        <path
          d={roundedSectorPath(part, corner, ends)}
          fill={mix(hueOf(hue, colours.hues), colours.box, PAIR_PALENESS)}
          key={hue === first ? "first" : "second"}
        />
      ))}
    </>
  );
};

export const RingField = ({
  segment,
  colours,
  faint = false,
}: {
  segment: RingSegment;
  colours: PaperColours;
  faint?: boolean;
}) => {
  const path = colours.corner
    ? roundedSectorPath(segment.sector, colours.corner)
    : segment.path;
  const outline = {
    stroke: colours.background,
    strokeLinejoin: "round" as const,
    strokeWidth: colours.gap ?? 0.5,
  };
  // In one colour the whole crown is one hue: a parent's field stays whole.
  if (segment.pair && !colours.tone) {
    return (
      <g
        {...personMark(segment.personId, segment.hue)}
        opacity={faint ? FAINT : undefined}
      >
        <PairHalves colours={colours} pair={segment.pair} segment={segment} />
        <path {...outline} d={path} fill="none" />
      </g>
    );
  }
  return (
    <path
      {...personMark(segment.personId, segment.hue)}
      {...outline}
      d={path}
      fill={fillOf(segment, colours)}
      opacity={faint ? FAINT : undefined}
    />
  );
};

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
