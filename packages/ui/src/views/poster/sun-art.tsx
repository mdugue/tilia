import { hueOf, inkOn, mix } from "./colours";
import { personMark } from "./pick";
import { DiscText, RingField, RingName } from "./ring-art";
import type { PaperColours } from "./ring-art";
import { CORE } from "./rings";
import type { SunFan, SunLayout } from "./sun";

/** The founder in the middle of a fan: name, and who they married. */
const Founder = ({ fan, colours }: { fan: SunFan; colours: PaperColours }) => {
  const fill = mix(
    hueOf(fan.group, colours.hues),
    colours.box,
    fan.ancestor ? 0.05 : 0.2
  );
  const { lines, partner, fontSize } = fan.founder;
  const rows = [
    ...lines.map((text) => ({ bold: true, text })),
    ...(partner ? [{ bold: false, text: `∞ ${partner}` }] : []),
  ];
  return (
    <g {...personMark(fan.founderId, fan.group)}>
      <circle
        cx={fan.x}
        cy={fan.y}
        fill={fill}
        r={CORE}
        stroke={colours.background}
        strokeWidth={1.5}
      />
      <DiscText
        fill={inkOn(fill, colours.ink, colours.box)}
        fontSize={fontSize}
        rows={rows}
        x={fan.x}
        y={fan.y}
      />
    </g>
  );
};

/**
 * One fan: first its shape in the colour of the paper and a little wider,
 * so that where it lies over an earlier fan it cuts that one off cleanly,
 * then its fields and names.
 */
export const SunFanArt = ({
  fan,
  colours,
}: {
  fan: SunFan;
  colours: PaperColours;
}) => (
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
      <RingField colours={colours} key={segment.personId} segment={segment} />
    ))}
    <Founder colours={colours} fan={fan} />
    {fan.segments.map((segment) => (
      <RingName colours={colours} key={segment.personId} segment={segment} />
    ))}
  </g>
);

const LABEL_SIZE = 30;

/** Every stem as a fan, with the places of origin written large behind. */
export const SunArt = ({
  sun,
  colours,
}: {
  sun: SunLayout;
  colours: PaperColours;
}) => (
  <g>
    {sun.fans.map((fan) => (
      <SunFanArt colours={colours} fan={fan} key={fan.founderId} />
    ))}
    {sun.labels.map((label) => (
      <text
        fill={hueOf(label.group, colours.hues)}
        fillOpacity={0.3}
        fontSize={LABEL_SIZE}
        fontWeight={700}
        key={label.name}
        textAnchor="middle"
        x={label.x}
        y={label.y}
      >
        {label.name}
      </text>
    ))}
  </g>
);
