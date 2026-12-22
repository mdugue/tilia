import { hueOf, inkOn, mix, pairHue, inked } from "./colours";
import type { Hues } from "./colours";
import type { Measure } from "./metrics";
import { personMark } from "./pick";
import {
  AXIS,
  BAR,
  NAME_PAD,
  ROW,
  rowY,
  TIMELINE_FONT,
  YEARS_GAP,
  YEARS_SHARE,
} from "./timeline";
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

/** A guessed or rough birth fades in, a death fades out, over this length. */
const FADE = 12;
const YEAR_FONT = 2.8;
/** The written years as a share of the axis's length, and the largest they get. */
const YEAR_GROWTH = 0.006;
const YEAR_LARGEST = 7;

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

/** The rim around a name that keeps lines off its letters, in mm. */
const NAME_RIM = 0.7;

/** How much of the name's ink the years after it take. */
const YEARS_INK = 0.62;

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
}) => {
  // Moved past a crease, a name no longer stands on the fading start.
  const fades = bar.fadeIn && bar.nameX === undefined;
  return (
    <text
      {...personMark(bar.personId, bar.group)}
      dominantBaseline="central"
      // A name that starts on a fading bar is read against the paper; one
      // that steps back for a marked line is set quietly.
      fill={
        marked && !bar.strong
          ? colours.muted
          : inkOn(
              fades ? colours.box : barFill(bar, colours, marked),
              colours.ink,
              colours.box
            )
      }
      fontSize={TIMELINE_FONT}
      fontWeight={bar.strong ? 600 : 400}
      // A rim in the bar's own colour: a line that passes behind the name
      // stops short of its letters. Only where the name lies on the solid
      // bar; on a fading start or past the bar's end it would show.
      {...(fades || bar.reach > bar.x1
        ? {}
        : {
            paintOrder: "stroke",
            stroke: barFill(bar, colours, marked),
            strokeLinejoin: "round",
            strokeWidth: NAME_RIM,
          })}
      x={bar.nameX ?? bar.x0 + NAME_PAD}
      y={rowY(bar.row, pitch)}
    >
      {bar.text}
      {bar.years ? (
        <tspan
          dx={YEARS_GAP}
          fillOpacity={YEARS_INK}
          fontSize={TIMELINE_FONT * YEARS_SHARE}
          fontWeight={400}
        >
          {bar.years}
        </tspan>
      ) : null}
    </text>
  );
};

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

/** The line from parents to their children, in mm, and how much of the ink it takes. */
const LINK_WIDTH = 0.22;
const LINK_INK = 0.42;
/** A way over more rows than this grows fainter the longer it is, down to `LINK_FAINT`. */
const LINK_NEAR = 16;
const LINK_FAINT = 0.14;
/** The dot on the edge of the parent's bar where a child's line begins. */
const LINK_DOT = 0.45;
/** The bend of a line into a child's bar, in mm. */
const LINK_BEND = 1;

type Link = TimelineLayout["links"][number];

/**
 * How much ink a way over so many rows, more than `LINK_NEAR`, takes: in a tree of thousands the
 * ones that run through hundreds of rows would stand like a fence before
 * all the short ones.
 */
const linkInk = (rows: number): number =>
  Math.max(LINK_FAINT, (LINK_INK * LINK_NEAR) / rows);

/**
 * The line from a couple to the children they had in one year: one fine line
 * in the ink, let through whatever lies under it, so it darkens a bar it
 * crosses a little instead of cutting it. It leaves each parent's bar at its
 * edge, with a dot, and bends into the start of each child's bar: so a line
 * that only passes a bar is told from one that ends there. The ways to near
 * parents are one path, so where they run together they are no darker; those
 * to a parent far off are another, fainter one. Where a parent's bar is over
 * by then or begins only later, the line goes along to it, and a child in the
 * same row is joined straight from its end.
 */
const LinkLine = ({
  link,
  colours,
  dot,
  pitch,
}: {
  link: Link;
  colours: TimelineColours;
  /** The dot's colour. */
  dot: string;
  pitch: number;
}) => {
  const { x, born } = link;
  const half = barHeight(pitch) / 2;
  const bend = Math.min(LINK_BEND, born - x, pitch / 2);
  const near: string[] = [];
  const far: string[] = [];
  let farthest = 0;
  const dots = new Map<string, { x: number; y: number }>();
  for (const parent of link.parents) {
    const start = Math.min(Math.max(x, parent.x0), parent.x1);
    for (const child of link.children) {
      const to = rowY(child, pitch);
      if (child === parent.row) {
        dots.set(`${parent.reach}:${to}`, { x: parent.reach, y: to });
        near.push(`M${parent.reach} ${to}H${born}`);
        continue;
      }
      const down = child > parent.row ? 1 : -1;
      const from = rowY(parent.row, pitch) + down * half;
      dots.set(`${start}:${from}`, { x: start, y: from });
      const rows = Math.abs(child - parent.row);
      farthest = Math.max(farthest, rows);
      (rows > LINK_NEAR ? far : near).push(
        `M${start} ${from}H${x}V${to - down * bend}Q${x} ${to} ${x + bend} ${to}H${born}`
      );
    }
  }
  return (
    <g>
      {[
        { id: "near", ink: LINK_INK, ways: near },
        { id: "far", ink: linkInk(farthest), ways: far },
      ].map(({ id, ink, ways }) =>
        ways.length > 0 ? (
          <path
            d={ways.join("")}
            fill="none"
            key={id}
            stroke={colours.ink}
            strokeOpacity={ink}
            strokeWidth={inked(LINK_WIDTH, colours)}
          />
        ) : null
      )}
      {[...dots].map(([key, at]) => (
        <circle cx={at.x} cy={at.y} fill={dot} key={key} r={LINK_DOT} />
      ))}
    </g>
  );
};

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
  const dot = mix(colours.ink, colours.box, 1 - LINK_INK - 0.2);
  // On a long axis the years are set larger, so they lead the eye on a
  // sheet where the lives are small.
  const yearSize = Math.min(
    Math.max(YEAR_FONT * 1.3, timeline.width * YEAR_GROWTH),
    YEAR_LARGEST
  );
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
                fontSize={yearSize}
                fontWeight={600}
                textAnchor="middle"
                x={tick.x}
                y={AXIS - 6}
              >
                {tick.year}
              </text>
              <text
                fill={colours.ink}
                fontSize={yearSize}
                fontWeight={600}
                textAnchor="middle"
                x={tick.x}
                y={bottom + 6 + yearSize * 0.72}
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
      {timeline.bars.map((bar) => (
        <Bar
          bar={bar}
          colours={colours}
          key={bar.personId}
          marked={timeline.marked}
          pitch={timeline.pitch}
        />
      ))}
      {timeline.links.map((link) => (
        <LinkLine
          colours={colours}
          dot={dot}
          key={`${link.x}:${link.children.join(",")}`}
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
