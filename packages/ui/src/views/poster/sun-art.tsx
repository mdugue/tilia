import type { SunFan, SunLayout, SunSegment } from "./sun";

/**
 * Colours of the places of origin. Like the themes they belong to the
 * paper, not to the app; each is mixed towards the colour of a box, so they
 * suit every theme.
 */
const ORIGIN_HUES = [
  "#3b6ea8",
  "#2f8f8a",
  "#5a9a5a",
  "#8a7a2a",
  "#c0703a",
  "#b84a5a",
  "#7a62b0",
  "#5f6b7a",
] as const;
const OTHER_HUE = "#8c8577";

interface SunColours {
  background: string;
  box: string;
  ink: string;
}

const channels = (hex: string): [number, number, number] => [
  Number.parseInt(hex.slice(1, 3), 16),
  Number.parseInt(hex.slice(3, 5), 16),
  Number.parseInt(hex.slice(5, 7), 16),
];

/** `hex` mixed with `towards`; `share` 0 is `hex`, 1 is `towards`. */
const mix = (hex: string, towards: string, share: number): string => {
  const from = channels(hex);
  const to = channels(towards);
  const parts = from.map((value, index) =>
    Math.round(value + ((to[index] ?? value) - value) * share)
      .toString(16)
      .padStart(2, "0")
  );
  return `#${parts.join("")}`;
};

const hueOf = (origin: number): string => ORIGIN_HUES[origin] ?? OTHER_HUE;

const DEEPEST_TINT = 5;

const fillOf = (
  segment: SunSegment,
  hue: string,
  colours: SunColours
): string => {
  if (segment.ancestor) {
    return mix(hue, colours.box, 0.2);
  }
  if (segment.married) {
    return mix(hue, colours.box, 0.85);
  }
  return mix(
    hue,
    colours.box,
    0.5 + 0.07 * Math.min(segment.depth, DEEPEST_TINT)
  );
};

const Field = ({
  segment,
  hue,
  colours,
}: {
  segment: SunSegment;
  hue: string;
  colours: SunColours;
}) => (
  <path
    d={segment.path}
    fill={fillOf(segment, hue, colours)}
    stroke={colours.background}
    strokeWidth={0.5}
  />
);

const Name = ({
  segment,
  colours,
}: {
  segment: SunSegment;
  colours: SunColours;
}) =>
  segment.text === null ? null : (
    <text
      dominantBaseline="central"
      fill={segment.ancestor ? colours.box : colours.ink}
      fontSize={segment.fontSize}
      fontWeight={segment.ancestor ? 600 : 400}
      textAnchor={segment.anchor}
      transform={`rotate(${segment.rotate.toFixed(1)} ${segment.x.toFixed(2)} ${segment.y.toFixed(2)})`}
      x={segment.x}
      y={segment.y}
    >
      {segment.text}
    </text>
  );

const FOUNDER_RADIUS = 13;
const LINE_HEIGHT = 1.15;

const Founder = ({ fan, colours }: { fan: SunFan; colours: SunColours }) => {
  const hue = hueOf(fan.origin);
  const { lines, partner, fontSize } = fan.founder;
  const rows = partner ? [...lines, `∞ ${partner}`] : lines;
  const top = fan.y - ((rows.length - 1) / 2) * fontSize * LINE_HEIGHT;
  return (
    <g>
      <circle
        cx={fan.x}
        cy={fan.y}
        fill={mix(hue, colours.box, fan.ancestor ? 0.05 : 0.2)}
        r={FOUNDER_RADIUS}
        stroke={colours.background}
        strokeWidth={1.5}
      />
      <text
        dominantBaseline="central"
        fill={colours.box}
        fontSize={fontSize}
        fontWeight={600}
        textAnchor="middle"
      >
        {rows.map((row, index) => (
          <tspan
            fontWeight={index < lines.length ? 600 : 400}
            key={row}
            x={fan.x}
            y={top + index * fontSize * LINE_HEIGHT}
          >
            {row}
          </tspan>
        ))}
      </text>
    </g>
  );
};

/**
 * One fan: first its shape in the colour of the paper and a little wider,
 * so that where it lies over an earlier fan it cuts that one off cleanly,
 * then its fields and names.
 */
const Fan = ({ fan, colours }: { fan: SunFan; colours: SunColours }) => {
  const hue = hueOf(fan.origin);
  return (
    <g>
      {fan.segments.map((segment) => (
        <path
          d={segment.path}
          fill={colours.background}
          key={`edge-${segment.personId}`}
          stroke={colours.background}
          strokeLinejoin="round"
          strokeWidth={4}
        />
      ))}
      {fan.segments.map((segment) => (
        <Field
          colours={colours}
          hue={hue}
          key={segment.personId}
          segment={segment}
        />
      ))}
      <Founder colours={colours} fan={fan} />
      {fan.segments.map((segment) => (
        <Name colours={colours} key={segment.personId} segment={segment} />
      ))}
    </g>
  );
};

const ORIGIN_LABEL = 30;
const ORIGIN_MIN_PERSONS = 30;

/** Every line as a sun fan, with the places of origin written large behind. */
export const SunArt = ({
  sun,
  colours,
}: {
  sun: SunLayout;
  colours: SunColours;
}) => (
  <g>
    {sun.fans.map((fan) => (
      <Fan colours={colours} fan={fan} key={fan.founderId} />
    ))}
    {sun.origins.map((origin, index) =>
      origin.name && origin.persons >= ORIGIN_MIN_PERSONS ? (
        <text
          fill={hueOf(index)}
          fillOpacity={0.3}
          fontSize={ORIGIN_LABEL}
          fontWeight={700}
          key={origin.name}
          textAnchor="middle"
          x={origin.x}
          y={origin.y}
        >
          {origin.name}
        </text>
      ) : null
    )}
  </g>
);
