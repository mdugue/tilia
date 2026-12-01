import { arc } from "d3-shape";

import { FAN_GAP, fitText, polar, sideGap, toDegrees } from "../layout";
import type { FanLayout, FanSegment, TextLine, TextPlacement } from "../layout";
import { num } from "./format";
import type {
  ChartLabels,
  ChartScene,
  SceneNode,
  SceneText,
  SlotLabel,
} from "./types";

const HALF = 2;
const QUARTER_TURN = 90;
const PLUS_FONT = 14;
const PLUS_SHIFT = 5;
const MIN_PLUS_ARC = 12;

/**
 * Every slot is a small card like a tree node: the same room to its
 * neighbours on all sides and rounded corners, only bent.
 */
const CORNER = 8;
const PAD_RADIUS = 100;
/** Share of its font size the sex dot takes in front of a line. */
const DOT_WIDTH = 1;

const outline = arc().cornerRadius(CORNER).padRadius(PAD_RADIUS);

const middleOf = (segment: FanSegment) => ({
  angle: (segment.startAngle + segment.endAngle) / HALF,
  radius: (segment.innerRadius + segment.outerRadius) / HALF,
});

const segmentPath = (segment: FanSegment): string => {
  const arcLength =
    (segment.endAngle - segment.startAngle) * middleOf(segment).radius;
  return (
    outline({
      endAngle: segment.endAngle,
      innerRadius:
        segment.innerRadius === 0 ? 0 : segment.innerRadius + FAN_GAP / HALF,
      outerRadius: segment.outerRadius - FAN_GAP / HALF,
      padAngle: sideGap(arcLength) / PAD_RADIUS,
      startAngle: segment.startAngle,
    }) ?? ""
  );
};

const rawText = (label: SlotLabel, line: TextLine): string =>
  ({
    given: label.given || label.name,
    name: label.name,
    surname: label.given ? label.surname : "",
    years: label.years,
  })[line.role];

/** Path the text of an arc line runs along, in reading direction. */
const arcTextPath = (
  segment: FanSegment,
  radius: number,
  flipped: boolean
): string => {
  const from = polar(radius, flipped ? segment.endAngle : segment.startAngle);
  const to = polar(radius, flipped ? segment.startAngle : segment.endAngle);
  const large = segment.endAngle - segment.startAngle > Math.PI ? 1 : 0;
  const sweep = flipped ? 0 : 1;
  const size = num(radius);
  return `M${num(from.x)},${num(from.y)}A${size},${size} 0 ${large} ${sweep} ${num(to.x)},${num(to.y)}`;
};

interface Anchor {
  x: number;
  y: number;
  rotate: number;
}

const radialAnchor = (
  segment: FanSegment,
  flipped: boolean,
  offset: number
): Anchor => {
  const { angle, radius } = middleOf(segment);
  const rotate = toDegrees(angle) + (flipped ? QUARTER_TURN : -QUARTER_TURN);
  const center = polar(radius, angle);
  const across = flipped ? -1 : 1;
  return {
    rotate,
    x: center.x + across * offset * Math.cos(angle),
    y: center.y + across * offset * Math.sin(angle),
  };
};

const anchorOf = (
  segment: FanSegment,
  placement: TextPlacement,
  line: TextLine
): Anchor =>
  placement.mode === "radial"
    ? radialAnchor(segment, placement.flipped, line.position)
    : { rotate: 0, x: 0, y: line.position };

const lineText = (
  segment: FanSegment,
  line: TextLine,
  text: string,
  dot: boolean
): SceneText => {
  const placement = segment.textPlacement;
  const base = {
    bold: line.role === "name" || line.role === "surname",
    dot,
    fontSize: line.fontSize,
    id: `t${segment.sosa}-${line.role}`,
    muted: line.role === "years",
    text,
  };
  if (placement.mode === "arc") {
    return {
      ...base,
      kind: "path",
      path: arcTextPath(segment, line.position, placement.flipped),
    };
  }
  return {
    ...base,
    anchor: "middle",
    kind: "plain",
    ...anchorOf(segment, placement, line),
  };
};

const personTexts = (segment: FanSegment, label: SlotLabel): SceneText[] => {
  const lines = segment.textPlacement.lines
    .map((line) => ({ line, raw: rawText(label, line) }))
    .filter((entry) => entry.raw);
  // The dot leads the dates, or the last line when no dates are shown.
  const years = lines.findIndex((entry) => entry.line.role === "years");
  const dotAt = years === -1 ? lines.length - 1 : years;
  return lines.map(({ line, raw }, position) => {
    const dot = position === dotAt;
    const room = line.maxLength - (dot ? line.fontSize * DOT_WIDTH : 0);
    return lineText(segment, line, fitText(raw, room, line.fontSize), dot);
  });
};

const plusText = (segment: FanSegment): SceneText[] => {
  const { angle, radius } = middleOf(segment);
  if ((segment.endAngle - segment.startAngle) * radius < MIN_PLUS_ARC) {
    return [];
  }
  const center = polar(radius, angle);
  return [
    {
      anchor: "middle",
      bold: false,
      fontSize: PLUS_FONT,
      id: `t${segment.sosa}-add`,
      kind: "plain",
      muted: true,
      rotate: 0,
      text: "+",
      x: center.x,
      y: center.y + PLUS_SHIFT,
    },
  ];
};

const emptyNode = (
  segment: FanSegment,
  labels: ChartLabels
): Pick<SceneNode, "label" | "sex" | "texts"> => ({
  label: labels.addParent,
  sex: null,
  texts: plusText(segment),
});

const toNode = (segment: FanSegment, labels: ChartLabels): SceneNode => {
  const label = labels.slots.get(segment.sosa);
  const content =
    segment.personId !== null && label
      ? {
          label: label.aria,
          sex: label.sex,
          texts: personTexts(segment, label),
        }
      : emptyNode(segment, labels);
  return {
    ...content,
    avatar: null,
    badge:
      segment.badge && segment.implex
        ? { ...segment.badge, text: `${segment.implex.occurrences}×` }
        : null,
    childId: segment.personId === null ? segment.childId : null,
    d: segmentPath(segment),
    generation: segment.ring,
    implexGroup: segment.implex?.group ?? null,
    personId: segment.personId,
    sosa: segment.sosa,
  };
};

const isDrawn = (segment: FanSegment): boolean =>
  segment.personId !== null || segment.childId !== null;

/** Arc around the centre, in two halves so a wide one stays unambiguous. */
const guideArc = (radius: number, from: number, to: number): string => {
  const size = num(radius);
  const [start, ...rest] = [from, (from + to) / HALF, to].map((angle) => {
    const point = polar(radius, angle);
    return `${num(point.x)},${num(point.y)}`;
  });
  return `M${start}${rest.map((point) => `A${size},${size} 0 0 1 ${point}`).join("")}`;
};

interface GuideRun {
  ring: number;
  radius: number;
  from: number;
  to: number;
  sosa: number;
}

/** One guide per stretch of left-out slots, along the outer edge of the cards. */
const guides = (layout: FanLayout): ChartScene["links"] => {
  const runs: GuideRun[] = [];
  let open = false;
  for (const segment of layout.segments) {
    const last = runs.at(-1);
    if (segment.ring === 0 || isDrawn(segment)) {
      open = false;
    } else if (open && last?.ring === segment.ring) {
      last.to = segment.endAngle;
    } else {
      open = true;
      runs.push({
        from: segment.startAngle,
        radius: segment.outerRadius - FAN_GAP / HALF,
        ring: segment.ring,
        sosa: segment.sosa,
        to: segment.endAngle,
      });
    }
  }
  return runs.map((run) => ({
    d: guideArc(run.radius, run.from, run.to),
    id: `g${run.sosa}`,
  }));
};

/**
 * Slots that are empty and have no known child are left out; faint ring
 * guides keep the fan's shape readable instead.
 */
export const buildFanScene = (
  layout: FanLayout,
  labels: ChartLabels
): ChartScene => ({
  bounds: layout.bounds,
  description: labels.description,
  kind: "fan",
  links: guides(layout),
  nodes: layout.segments
    .filter(isDrawn)
    .map((segment) => toNode(segment, labels)),
  title: labels.title,
});
