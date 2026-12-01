import { arc } from "d3-shape";

import { fitText, polar, toDegrees } from "../layout";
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
const GAP = 5;
const CORNER = 8;
const PAD_RADIUS = 100;

const outline = arc()
  .cornerRadius(CORNER)
  .padRadius(PAD_RADIUS)
  .padAngle(GAP / PAD_RADIUS);

const segmentPath = (segment: FanSegment): string =>
  outline({
    endAngle: segment.endAngle,
    innerRadius:
      segment.innerRadius === 0 ? 0 : segment.innerRadius + GAP / HALF,
    outerRadius: segment.outerRadius - GAP / HALF,
    startAngle: segment.startAngle,
  }) ?? "";

const textOf = (label: SlotLabel, line: TextLine): string => {
  const raw = {
    given: label.given || label.name,
    name: label.name,
    surname: label.given ? label.surname : "",
    years: label.years,
  }[line.role];
  return fitText(raw, line.maxLength, line.fontSize);
};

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

const middleOf = (segment: FanSegment) => ({
  angle: (segment.startAngle + segment.endAngle) / HALF,
  radius: (segment.innerRadius + segment.outerRadius) / HALF,
});

/** Anchor of a rotated line that sits `offset` px across the reading axis. */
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
    .map((line) => ({ line, text: textOf(label, line) }))
    .filter((entry) => entry.text);
  // The dot leads the dates, or the last line when no dates are shown.
  const years = lines.findIndex((entry) => entry.line.role === "years");
  const dotAt = years === -1 ? lines.length - 1 : years;
  return lines.map((entry, position) =>
    lineText(segment, entry.line, entry.text, position === dotAt)
  );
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

/** Outer edge of a ring across the whole opening, as two short arcs. */
const ringGuide = (radius: number, opening: number): string => {
  const size = num(radius);
  const points = [-opening / HALF, 0, opening / HALF].map((angle) =>
    polar(radius, angle)
  );
  const [start, ...rest] = points.map(
    (point) => `${num(point.x)},${num(point.y)}`
  );
  return `M${start}${rest.map((point) => `A${size},${size} 0 0 1 ${point}`).join("")}`;
};

const guides = (layout: FanLayout): ChartScene["links"] => {
  const radii = new Set(
    layout.segments
      .filter((segment) => segment.ring > 0)
      .map((segment) => segment.outerRadius)
  );
  return [...radii].map((radius) => ({
    d: ringGuide(radius, layout.opening),
    id: `g${num(radius)}`,
  }));
};

const isDrawn = (segment: FanSegment): boolean =>
  segment.personId !== null || segment.childId !== null;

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
