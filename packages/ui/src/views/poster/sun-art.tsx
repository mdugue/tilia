import { useId } from "react";

import { hueOf, inkOn, mix, inked } from "./colours";
import { personMark } from "./pick";
import { DiscText, FAINT, RingField, RingName } from "./ring-art";
import type { PaperColours } from "./ring-art";
import { CORE, point } from "./rings";
import type { RingSegment } from "./rings";
import type { SunAxis, SunBridge, SunCrown, SunFan, SunLayout } from "./sun";

/** Persons marked on the poster; without a mark everyone shows as laid out. */
type Marked = ReadonlySet<string> | null;

/** The founder in the middle of a fan: name, and who they married. */
const Founder = ({
  fan,
  colours,
  marked,
}: {
  fan: SunFan;
  colours: PaperColours;
  marked: Marked;
}) => {
  const strong = marked ? marked.has(fan.founderId) : fan.ancestor;
  // In one colour a founder who stands out is the colour itself, the top of
  // the crown.
  // Who does not stand out is a little paler, in one colour too.
  const paler = colours.tone ? 0 : 0.05;
  const fill = mix(
    hueOf(fan.group, colours.hues),
    colours.box,
    strong ? paler : 0.2
  );
  const { lines, partner, fontSize } = fan.founder;
  const rows = [
    ...lines.map((text) => ({ bold: true, text })),
    ...(partner ? [{ bold: false, text: `∞ ${partner}` }] : []),
  ];
  const faint = marked !== null && !strong;
  return (
    <g
      {...personMark(fan.founderId, fan.group)}
      opacity={faint ? FAINT : undefined}
    >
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

/** A field as it shows under a mark: marked ones strong, the rest faint. */
const underMark = (
  segment: RingSegment,
  marked: Marked
): { segment: RingSegment; faint: boolean } => {
  if (!marked) {
    return { faint: false, segment };
  }
  const strong = marked.has(segment.personId);
  return { faint: !strong, segment: { ...segment, strong } };
};

/**
 * One fan: first its shape in the colour of the paper and a little wider,
 * so that where it lies over an earlier fan it cuts that one off cleanly,
 * then its fields and names, each bent along its ring where it runs
 * along it.
 */
export const SunFanArt = ({
  fan,
  colours,
  marked = null,
}: {
  fan: SunFan;
  colours: PaperColours;
  marked?: Marked;
}) => {
  const shown = fan.segments.map((segment) => underMark(segment, marked));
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
      {shown.map(({ segment, faint }) => (
        <RingField
          colours={colours}
          faint={faint}
          key={segment.personId}
          segment={segment}
        />
      ))}
      <Founder colours={colours} fan={fan} marked={marked} />
      {shown.map(({ segment, faint }) => (
        <RingName
          colours={colours}
          curved
          faint={faint}
          key={segment.personId}
          segment={segment}
        />
      ))}
    </g>
  );
};

/** How much of the ink a crown's colour takes, so it reads on the paper. */
const CROWN_INK = 0.45;

/**
 * The stem's name bent over its fan: read left to right, clockwise over
 * the top and the other way round underneath.
 */
const Crown = ({
  fan,
  crown,
  colours,
  faint,
}: {
  fan: SunFan;
  crown: SunCrown;
  colours: PaperColours;
  faint: boolean;
}) => {
  const id = useId();
  const { angle, radius, size, text } = crown;
  const below = Math.sin(angle) > 0;
  const [start, end] = below
    ? [angle + CROWN_ARC, angle - CROWN_ARC]
    : [angle - CROWN_ARC, angle + CROWN_ARC];
  const [x0, y0] = point(fan.x, fan.y, radius, start);
  const [x1, y1] = point(fan.x, fan.y, radius, end);
  const r = radius.toFixed(2);
  return (
    <g opacity={faint ? FAINT : undefined} pointerEvents="none">
      <path
        d={`M${x0.toFixed(2)},${y0.toFixed(2)}A${r},${r} 0 0 ${below ? 0 : 1} ${x1.toFixed(2)},${y1.toFixed(2)}`}
        fill="none"
        id={id}
      />
      <text
        dominantBaseline="central"
        fill={mix(hueOf(fan.group, colours.hues), colours.ink, CROWN_INK)}
        fontSize={size}
        fontWeight={600}
        textAnchor="middle"
      >
        <textPath href={`#${id}`} startOffset="50%">
          {text}
        </textPath>
      </text>
    </g>
  );
};
/** Half the arc a crown's line is drawn on: more than any crown takes. */
const CROWN_ARC = 1.4;

/** How far a bridge bows out, as a share of its length. */
const BOW = 0.18;
const BRIDGE_WIDTH = 0.35;
const BRIDGE_DASH = "1.4 1.6";
const BRIDGE_END = 0.8;
/** Ties are dotted, so they never read as a line of descent. */
const TIE_DASH = "0.1 1.2";
const BRIDGE_OPACITY = 0.45;

/**
 * A soft dashed curve from a parent's field to the field their children
 * go on from, in a muted ink, so that many of them stay in the background.
 */
const Bridge = ({
  bridge,
  colours,
  faint,
  dash = BRIDGE_DASH,
}: {
  bridge: SunBridge;
  colours: PaperColours;
  faint: boolean;
  dash?: string;
}) => {
  const [x1, y1] = bridge.from;
  const [x2, y2] = bridge.to;
  const cx = (x1 + x2) / 2 - (y2 - y1) * BOW;
  const cy = (y1 + y2) / 2 + (x2 - x1) * BOW;
  const stroke = mix(hueOf(bridge.group, colours.hues), colours.muted, 0.6);
  return (
    <g
      fill={stroke}
      opacity={faint ? FAINT * BRIDGE_OPACITY : BRIDGE_OPACITY}
      pointerEvents="none"
      stroke={stroke}
      strokeLinecap="round"
      strokeWidth={inked(BRIDGE_WIDTH, colours)}
    >
      <path
        d={`M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`}
        fill="none"
        strokeDasharray={dash}
      />
      <circle cx={x1} cy={y1} r={BRIDGE_END} stroke="none" />
      <circle cx={x2} cy={y2} r={BRIDGE_END} stroke="none" />
    </g>
  );
};

const YEAR_SIZE = 4.5;

/** Years under fans laid along time, with faint lines up behind the fans. */
const TimeAxis = ({
  axis,
  colours,
  undated,
}: {
  axis: SunAxis;
  colours: PaperColours;
  /** Said over the stems without a year. */
  undated: string;
}) => {
  const tickEnd = axis.y + 2;
  const yearY = tickEnd + YEAR_SIZE * 1.4;
  return (
    <g pointerEvents="none">
      {axis.ticks.map((tick) => (
        <g key={tick.year}>
          <line
            stroke={colours.muted}
            strokeOpacity={0.35}
            strokeWidth={inked(0.25, colours)}
            x1={tick.x}
            x2={tick.x}
            y1={0}
            y2={tickEnd}
          />
          <text
            fill={colours.ink}
            fontSize={YEAR_SIZE}
            fontWeight={600}
            textAnchor="middle"
            x={tick.x}
            y={yearY}
          >
            {tick.year}
          </text>
        </g>
      ))}
      <line
        stroke={colours.ink}
        strokeWidth={inked(0.35, colours)}
        x1={axis.from}
        x2={axis.to}
        y1={axis.y}
        y2={axis.y}
      />
      {axis.undated === null ? null : (
        <text
          fill={colours.muted}
          fontSize={YEAR_SIZE}
          textAnchor="middle"
          x={axis.undated}
          y={yearY}
        >
          {undated}
        </text>
      )}
    </g>
  );
};

/** Up to this many bridges all show; more of them become a tangle. */
const MOST_BRIDGES = 6;

/**
 * The bridges a poster draws. A few all show. Of many, only those of the
 * persons who stand out (the line of the person the poster is made for),
 * so a large family keeps a few clear lines instead of a web; where no
 * one stands out, all of them stay, faint.
 */
const bridgesShown = (
  sun: SunLayout,
  marked: Marked
): { bridge: SunBridge; faint: boolean }[] => {
  if (sun.bridges.length <= MOST_BRIDGES) {
    return sun.bridges.map((bridge) => ({
      bridge,
      faint: marked !== null && !marked.has(bridge.fromId),
    }));
  }
  const strong =
    marked ??
    new Set(
      sun.fans.flatMap((fan) => [
        ...(fan.ancestor ? [fan.founderId] : []),
        ...fan.segments
          .filter((segment) => segment.strong)
          .map((segment) => segment.personId),
      ])
    );
  const own = sun.bridges.filter((bridge) => strong.has(bridge.fromId));
  return own.length > 0
    ? own.map((bridge) => ({ bridge, faint: false }))
    : sun.bridges.map((bridge) => ({ bridge, faint: true }));
};

/** Every stem as a fan, with the places of origin written large behind. */
export const SunArt = ({
  sun,
  colours,
  bridges = false,
  ties = false,
  marked = null,
  undated,
}: {
  sun: SunLayout;
  colours: PaperColours;
  bridges?: boolean;
  ties?: boolean;
  marked?: Marked;
  undated: string;
}) => (
  <g>
    {sun.axis ? (
      <TimeAxis axis={sun.axis} colours={colours} undated={undated} />
    ) : null}
    {sun.fans.map((fan) => (
      <SunFanArt
        colours={colours}
        fan={fan}
        key={fan.founderId}
        marked={marked}
      />
    ))}
    {sun.fans.map((fan) =>
      fan.crown ? (
        <Crown
          colours={colours}
          crown={fan.crown}
          fan={fan}
          faint={
            marked !== null &&
            !marked.has(fan.founderId) &&
            !fan.segments.some((segment) => marked.has(segment.personId))
          }
          key={fan.founderId}
        />
      ) : null
    )}
    {sun.labels.map((label) => (
      <text
        fill={hueOf(label.group, colours.hues)}
        fillOpacity={0.3}
        fontSize={label.size}
        fontWeight={700}
        key={label.name}
        textAnchor="middle"
        x={label.x}
        y={label.y}
      >
        {label.name}
      </text>
    ))}
    {bridges
      ? bridgesShown(sun, marked).map(({ bridge, faint }) => (
          <Bridge
            bridge={bridge}
            colours={colours}
            faint={faint}
            key={`${bridge.fromId}:${bridge.toId}`}
          />
        ))
      : null}
    {ties
      ? sun.ties.map((tie) => (
          <Bridge
            bridge={tie}
            colours={colours}
            dash={TIE_DASH}
            faint={marked !== null && !marked.has(tie.fromId)}
            key={`tie:${tie.fromId}:${tie.toId}`}
          />
        ))
      : null}
  </g>
);
