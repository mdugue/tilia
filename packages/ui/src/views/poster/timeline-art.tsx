import { useTranslation } from "../../i18n";
import { hueOf, inkOn, mix } from "./colours";
import type { Hues } from "./colours";
import { personMark } from "./pick";
import { AXIS, BAR, ROW, rowY, TIMELINE_FONT } from "./timeline";
import type { TimelineBar, TimelineLayout } from "./timeline";

interface TimelineColours {
  background: string;
  box: string;
  ink: string;
  muted: string;
  line: string;
  stroke: string;
  hues: Hues;
}

const PAD = 0.8;
/** A guessed or rough birth fades in, a death fades out, over this length. */
const FADE = 12;
const YEAR_FONT = 2.8;

const BAR_GROWTH = 1.5;
/** Bars grow a little with their rows, never into each other. */
const barHeight = (pitch: number): number =>
  Math.min(BAR * BAR_GROWTH, pitch - (ROW - BAR));

const barFill = (bar: TimelineBar, colours: TimelineColours): string => {
  const hue = hueOf(bar.group, colours.hues);
  if (bar.strong) {
    return mix(hue, colours.box, 0.35);
  }
  return mix(hue, colours.box, bar.married ? 0.75 : 0.5);
};

/** The steps a guessed start or end fades through, from the solid bar out. */
const FADE_STEPS = [0.55, 0.25] as const;

const Bar = ({
  bar,
  colours,
  pitch,
}: {
  bar: TimelineBar;
  colours: TimelineColours;
  pitch: number;
}) => {
  const height = barHeight(pitch);
  const y = rowY(bar.row, pitch) - height / 2;
  const fill = barFill(bar, colours);
  const length = bar.x1 - bar.x0;
  const ends = Number(bar.fadeIn) + Number(bar.fadeOut);
  const fade = ends > 0 ? Math.min(FADE, length / (2 * ends)) : 0;
  const step = fade / FADE_STEPS.length;
  const from = bar.x0 + (bar.fadeIn ? fade : 0);
  const solid = length - fade * ends;
  const steps = (edge: number, outwards: 1 | -1) =>
    FADE_STEPS.map((opacity, index) => (
      <rect
        fill={fill}
        fillOpacity={opacity}
        height={height}
        key={opacity}
        width={step}
        x={outwards === 1 ? edge + index * step : edge - (index + 1) * step}
        y={y}
      />
    ));
  return (
    <g {...personMark(bar.personId, bar.group)}>
      {bar.fadeIn ? steps(from, -1) : null}
      <rect fill={fill} height={height} width={solid} x={from} y={y} />
      {bar.fadeOut ? steps(from + solid, 1) : null}
    </g>
  );
};

/** The name on a bar, drawn above the lines between parents and children. */
const BarName = ({
  bar,
  colours,
  pitch,
}: {
  bar: TimelineBar;
  colours: TimelineColours;
  pitch: number;
}) => (
  <text
    {...personMark(bar.personId, bar.group)}
    dominantBaseline="central"
    // A name that starts on a fading bar is read against the paper.
    fill={inkOn(
      bar.fadeIn ? colours.box : barFill(bar, colours),
      colours.ink,
      colours.box
    )}
    fontSize={TIMELINE_FONT}
    fontWeight={bar.strong ? 600 : 400}
    x={bar.x0 + PAD}
    y={rowY(bar.row, pitch)}
  >
    {bar.text}
  </text>
);

/** Lives on a time axis, with the times the family lived through behind. */
export const TimelineArt = ({
  timeline,
  colours,
}: {
  timeline: TimelineLayout;
  colours: TimelineColours;
}) => {
  const { t } = useTranslation("poster");
  const bottom = timeline.height - AXIS;
  return (
    <g>
      {timeline.eras.map((era) => (
        <g key={era.id}>
          <rect
            fill={colours.line}
            fillOpacity={0.14}
            height={bottom - AXIS}
            width={Math.max(era.x1 - era.x0, 1)}
            x={era.x0}
            y={AXIS}
          />
          <text
            fill={colours.muted}
            fontSize={YEAR_FONT}
            fontStyle="italic"
            x={era.x0 + 0.8}
            y={AXIS - 1.5}
          >
            {t(`era.${era.id}`)}
          </text>
        </g>
      ))}
      {timeline.ticks.map((tick) => (
        <g key={tick.year}>
          <line
            stroke={colours.stroke}
            strokeOpacity={tick.major ? 0.9 : 0.45}
            strokeWidth={tick.major ? 0.3 : 0.15}
            x1={tick.x}
            x2={tick.x}
            y1={AXIS - (tick.major ? 4 : 2)}
            y2={bottom + (tick.major ? 4 : 2)}
          />
          {tick.major ? (
            <>
              <text
                fill={colours.ink}
                fontSize={YEAR_FONT * 1.3}
                fontWeight={600}
                textAnchor="middle"
                x={tick.x}
                y={AXIS - 6}
              >
                {tick.year}
              </text>
              <text
                fill={colours.ink}
                fontSize={YEAR_FONT * 1.3}
                fontWeight={600}
                textAnchor="middle"
                x={tick.x}
                y={bottom + 9}
              >
                {tick.year}
              </text>
            </>
          ) : null}
        </g>
      ))}
      {timeline.bars.map((bar) => (
        <Bar
          bar={bar}
          colours={colours}
          key={bar.personId}
          pitch={timeline.pitch}
        />
      ))}
      {timeline.links.map((link) => (
        <g key={`${link.x}:${link.from}:${link.to}`}>
          <line
            stroke={colours.line}
            strokeWidth={0.25}
            x1={link.x}
            x2={link.x}
            y1={rowY(link.from, timeline.pitch)}
            y2={rowY(link.to, timeline.pitch)}
          />
          <circle
            cx={link.x}
            cy={rowY(link.from, timeline.pitch)}
            fill={colours.line}
            r={0.5}
          />
        </g>
      ))}
      {timeline.bars.map((bar) => (
        <BarName
          bar={bar}
          colours={colours}
          key={bar.personId}
          pitch={timeline.pitch}
        />
      ))}
    </g>
  );
};
