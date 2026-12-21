import { hueOf, inkOn, mix, pairHue, inked } from "./colours";
import type { Hues } from "./colours";
import type { Measure } from "./metrics";
import { personMark } from "./pick";
import { AXIS, BAR, ROW, rowY, TIMELINE_FONT } from "./timeline";
import type { EraId, TimelineBar, TimelineLayout } from "./timeline";

interface TimelineColours {
  background: string;
  box: string;
  ink: string;
  muted: string;
  line: string;
  stroke: string;
  /** The thinnest line that still prints, in the drawing's millimetres. */
  thin?: number;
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

/** With one person's blood line marked, everyone else is this pale. */
const STEPPED_BACK = 0.85;

const barFill = (
  bar: TimelineBar,
  colours: TimelineColours,
  marked: boolean
): string => {
  const hue = bar.pair
    ? pairHue(bar.pair, colours.hues)
    : hueOf(bar.group, colours.hues);
  if (bar.strong) {
    return mix(hue, colours.box, marked ? 0.2 : 0.35);
  }
  if (marked) {
    return mix(hue, colours.box, STEPPED_BACK);
  }
  return mix(hue, colours.box, bar.married ? 0.75 : 0.5);
};

/** The steps a guessed start or end fades through, from the solid bar out. */
const FADE_STEPS = [0.55, 0.25] as const;

const Bar = ({
  bar,
  colours,
  pitch,
  marked,
}: {
  bar: TimelineBar;
  colours: TimelineColours;
  pitch: number;
  marked: boolean;
}) => {
  const height = barHeight(pitch);
  const y = rowY(bar.row, pitch) - height / 2;
  const fill = barFill(bar, colours, marked);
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
  marked,
}: {
  bar: TimelineBar;
  colours: TimelineColours;
  pitch: number;
  marked: boolean;
}) => (
  <text
    {...personMark(bar.personId, bar.group)}
    dominantBaseline="central"
    // A name that starts on a fading bar is read against the paper; one
    // that steps back for a marked line is set quietly.
    fill={
      marked && !bar.strong
        ? colours.muted
        : inkOn(
            bar.fadeIn ? colours.box : barFill(bar, colours, marked),
            colours.ink,
            colours.box
          )
    }
    fontSize={TIMELINE_FONT}
    fontWeight={bar.strong ? 600 : 400}
    x={bar.x0 + PAD}
    y={rowY(bar.row, pitch)}
  >
    {bar.text}
  </text>
);

/** Where the name of an era stands: over the axis, and under it where the one before would be in the way. */
const ERA_ABOVE = 1.5;
const ERA_BELOW = 3.6;
/** Room kept between two names of eras, in mm. */
const ERA_GAP = 2;
/** Italic letters run a little wider than the upright ones measured. */
const ITALIC = 1.06;

interface EraLabel {
  id: string;
  text: string;
  x: number;
  below: boolean;
}

/**
 * The names of the eras, each over the axis where it begins; a name that
 * would run into the one before goes under the axis instead.
 */
const eraLabels = (
  timeline: TimelineLayout,
  nameOf: (id: EraId) => string,
  measure: Measure
): EraLabel[] => {
  const ends = {
    above: Number.NEGATIVE_INFINITY,
    below: Number.NEGATIVE_INFINITY,
  };
  return timeline.eras.map((era) => {
    const text = nameOf(era.id);
    const x = era.x0 + 0.8;
    const below = ends.above + ERA_GAP > x && ends.below < ends.above;
    const end = x + measure(text) * YEAR_FONT * ITALIC;
    if (below) {
      ends.below = end;
    } else {
      ends.above = end;
    }
    return { below, id: era.id, text, x };
  });
};

/** A line that passes other rows: drawn over their bars, set off by a rim of paper. */
const passes = (link: TimelineLayout["links"][number]): boolean =>
  Math.abs(link.from - link.to) > 1;

/** The rim of paper on both sides of a line drawn over bars, in mm. */
const LINK_RIM = 0.7;
/** A fine line in the ink's colour reads sharper in print than a broad pale one. */
const LINK_WIDTH = 0.18;
const LINK_PALE = 0.4;

/**
 * A parent's line down to a child. Between neighbouring rows it runs under
 * the bars; one that passes other rows is drawn over them with a rim of
 * paper, so it reads whole and plainly crosses the lives between.
 */
const LinkLine = ({
  link,
  colours,
  pitch,
}: {
  link: TimelineLayout["links"][number];
  colours: TimelineColours;
  pitch: number;
}) => {
  const y1 = rowY(link.from, pitch);
  const y2 = rowY(link.to, pitch);
  return (
    <g>
      {passes(link) && (
        <line
          stroke={colours.background}
          strokeWidth={LINK_RIM}
          x1={link.x}
          x2={link.x}
          y1={y1}
          y2={y2}
        />
      )}
      <line
        stroke={mix(colours.ink, colours.background, LINK_PALE)}
        strokeWidth={inked(LINK_WIDTH, colours)}
        x1={link.x}
        x2={link.x}
        y1={y1}
        y2={y2}
      />
    </g>
  );
};

/** Over the bars, a dot on the parent. */
const LinkDot = ({
  link,
  colours,
  pitch,
}: {
  link: TimelineLayout["links"][number];
  colours: TimelineColours;
  pitch: number;
}) => (
  <circle
    cx={link.x}
    cy={rowY(link.from, pitch)}
    fill={mix(colours.ink, colours.background, LINK_PALE)}
    r={0.42}
  />
);

/** Lives on a time axis, with the times the family lived through behind. */
export const TimelineArt = ({
  timeline,
  colours,
  measure,
  eraName,
}: {
  timeline: TimelineLayout;
  colours: TimelineColours;
  measure: Measure;
  /** The name of a time the family lived through. */
  eraName: (id: EraId) => string;
}) => {
  const bottom = timeline.height - AXIS;
  return (
    <g>
      {timeline.eras.map((era) => (
        <g key={era.id}>
          <rect
            fill={colours.line}
            fillOpacity={0.1}
            height={bottom - AXIS}
            width={Math.max(era.x1 - era.x0, 1)}
            x={era.x0}
            y={AXIS}
          />
        </g>
      ))}
      {timeline.ticks.map((tick) => (
        <g key={tick.year}>
          <line
            stroke={colours.stroke}
            strokeOpacity={tick.major ? 0.9 : 0.45}
            strokeWidth={inked(tick.major ? 0.3 : 0.15, colours)}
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
      {eraLabels(timeline, eraName, measure).map((label) => (
        <text
          fill={colours.muted}
          fontSize={YEAR_FONT}
          fontStyle="italic"
          key={label.id}
          // A halo in the paper's colour lifts the words off the lines.
          paintOrder="stroke"
          stroke={colours.background}
          strokeLinejoin="round"
          strokeWidth={0.8}
          x={label.x}
          y={label.below ? bottom + ERA_BELOW : AXIS - ERA_ABOVE}
        >
          {label.text}
        </text>
      ))}
      {timeline.links
        .filter((link) => !passes(link))
        .map((link) => (
          <LinkLine
            colours={colours}
            key={`${link.x}:${link.from}:${link.to}`}
            link={link}
            pitch={timeline.pitch}
          />
        ))}
      {timeline.bars.map((bar) => (
        <Bar
          bar={bar}
          colours={colours}
          key={bar.personId}
          marked={timeline.marked}
          pitch={timeline.pitch}
        />
      ))}
      {timeline.links.filter(passes).map((link) => (
        <LinkLine
          colours={colours}
          key={`${link.x}:${link.from}:${link.to}`}
          link={link}
          pitch={timeline.pitch}
        />
      ))}
      {timeline.links.map((link) => (
        <LinkDot
          colours={colours}
          key={`${link.x}:${link.from}:${link.to}`}
          link={link}
          pitch={timeline.pitch}
        />
      ))}
      {timeline.bars.map((bar) => (
        <BarName
          bar={bar}
          colours={colours}
          key={bar.personId}
          marked={timeline.marked}
          pitch={timeline.pitch}
        />
      ))}
    </g>
  );
};
