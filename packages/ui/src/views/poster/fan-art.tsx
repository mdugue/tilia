import { inked, inkOn, mix } from "./colours";
import type { FanPoster } from "./fan";
import { personMark } from "./pick";
import { DiscText, RingField, RingName } from "./ring-art";
import type { PaperColours } from "./ring-art";
import { roundedSectorPath } from "./rings";
import type { Sector } from "./rings";

/** The two hairlines inside the middle disc, from its edge, and their widths, on the paper, in mm. */
const DISC_LINES = [
  { inset: 1.1, width: 0.2 },
  { inset: 1.55, width: 0.12 },
] as const;
/** Generation numbers stand this large on the paper, in mm. */
const MARK_SIZE = 2.6;

/** An empty field's line, in mm, and how far it steps back from the ink. */
const EMPTY_LINE = 0.2;
const EMPTY_PALE = 0.45;

/**
 * The field of an ancestor no one knows yet: only its outline, drawn a
 * little inside its room so it stands free of its neighbours.
 */
const EmptyField = ({
  sector,
  colours,
}: {
  sector: Sector;
  colours: PaperColours;
}) => {
  const line = inked(EMPTY_LINE, colours);
  const inset = (colours.gap ?? 0.5) / 2 + line / 2;
  const turn = inset / ((sector.inner + sector.outer) / 2);
  const inside = {
    ...sector,
    from: sector.from + turn,
    inner: sector.inner + inset,
    outer: sector.outer - inset,
    to: sector.to - turn,
  };
  if (inside.to <= inside.from) {
    return null;
  }
  return (
    <path
      d={roundedSectorPath(inside, colours.corner ?? 0)}
      fill="none"
      pointerEvents="none"
      stroke={mix(colours.muted, colours.background, EMPTY_PALE)}
      strokeWidth={line}
    />
  );
};

/** One fan around a person: the person in the middle, the rings around. */
export const FanPosterArt = ({
  fan,
  colours,
  accent,
  scale,
  marks,
}: {
  fan: FanPoster;
  colours: PaperColours;
  /** Colour of the middle disc's rings. */
  accent: string;
  /** How far the drawing is shrunk on the paper. */
  scale: number;
  /** Number the generations beside the fan. */
  marks: boolean;
}) => {
  const { centre } = fan;
  // In one colour the person in the middle is the colour itself, and the
  // rings before the branches part (no group of their own) carry it on
  // instead of grey, so the crown fades from the middle unbroken.
  const { tone } = colours;
  const fill = tone ?? mix(accent, colours.box, 0.85);
  const rings = tone
    ? { ...colours, hues: [...colours.hues.slice(0, -1), tone] }
    : colours;
  const rows = [
    ...centre.lines.map((text) => ({ bold: true, text })),
    ...(centre.years ? [{ bold: false, small: true, text: centre.years }] : []),
    ...(centre.partner
      ? [{ bold: false, small: true, text: `∞ ${centre.partner}` }]
      : []),
  ];
  return (
    <g>
      {fan.empty.map((sector) => (
        <EmptyField
          colours={colours}
          key={`${sector.inner}-${sector.from}`}
          sector={sector}
        />
      ))}
      {fan.segments.map((segment, index) => (
        <RingField
          colours={rings}
          // A person met twice in the ancestors has two fields.
          // oxlint-disable-next-line react/no-array-index-key
          key={`${segment.personId}-${index}`}
          segment={segment}
        />
      ))}
      <circle
        {...personMark(
          centre.personId,
          undefined,
          centre.partnerId ? [centre.partnerId] : []
        )}
        cx={centre.x}
        cy={centre.y}
        fill={fill}
        r={centre.radius}
        stroke={colours.background}
        strokeWidth={colours.gap ?? 0.5}
      />
      {DISC_LINES.map(({ inset, width }) => (
        <circle
          cx={centre.x}
          cy={centre.y}
          fill="none"
          key={inset}
          pointerEvents="none"
          r={centre.radius - inset / scale}
          stroke={tone ? colours.box : accent}
          strokeWidth={width / scale}
        />
      ))}
      <DiscText
        fill={inkOn(fill, colours.ink, colours.box)}
        fontSize={centre.fontSize}
        rows={rows}
        x={centre.x}
        y={centre.y}
      />
      {fan.segments.map((segment, index) => (
        <RingName
          colours={rings}
          curved
          // oxlint-disable-next-line react/no-array-index-key
          key={`${segment.personId}-${index}`}
          segment={segment}
        />
      ))}
      {marks
        ? fan.marks.map((mark) => (
            <text
              dominantBaseline="central"
              fill={colours.muted}
              fontSize={MARK_SIZE / scale}
              key={mark.label}
              pointerEvents="none"
              textAnchor="middle"
              x={mark.x}
              y={mark.y}
            >
              {mark.label}
            </text>
          ))
        : null}
    </g>
  );
};
