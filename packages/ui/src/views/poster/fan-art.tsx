import { inkOn, mix } from "./colours";
import type { FanPoster } from "./fan";
import { personMark } from "./pick";
import { DiscText, RingField, RingName } from "./ring-art";
import type { PaperColours } from "./ring-art";

/** One fan around a person: the person in the middle, the rings around. */
export const FanPosterArt = ({
  fan,
  colours,
  accent,
}: {
  fan: FanPoster;
  colours: PaperColours;
  /** Colour of the middle disc's edge. */
  accent: string;
}) => {
  const { centre } = fan;
  // In one colour the person in the middle is the colour itself, and the
  // rings before the branches part (no group of their own) carry it on
  // instead of grey, so the crown fades from the middle unbroken.
  const tone = colours.hues[0] ?? accent;
  const fill = colours.mono ? tone : mix(accent, colours.box, 0.85);
  const rings = colours.mono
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
        {...personMark(centre.personId)}
        cx={centre.x}
        cy={centre.y}
        fill={fill}
        r={centre.radius}
        stroke={accent}
        strokeWidth={0.8}
      />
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
          // oxlint-disable-next-line react/no-array-index-key
          key={`${segment.personId}-${index}`}
          segment={segment}
        />
      ))}
    </g>
  );
};
