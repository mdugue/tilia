import { hueOf, inkOn, mix } from "./colours";
import type { Hues } from "./colours";
import { personMark } from "./pick";
import type { RingSegment } from "./rings";

/** The colours of the paper a round chart is printed on. */
export interface PaperColours {
  background: string;
  box: string;
  ink: string;
  muted: string;
  /** The colour of each group. */
  hues: Hues;
}

const DEEPEST_TINT = 5;

/** Strong for the persons that stand out, pale for who married in. */
const fillOf = (segment: RingSegment, colours: PaperColours): string => {
  const hue = hueOf(segment.hue, colours.hues);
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

/** Size of the years under a name, as `rings.ts` reserves room for them. */
const YEARS_EM = 0.78;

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
          fontSize={row.small ? `${YEARS_EM}em` : undefined}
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
