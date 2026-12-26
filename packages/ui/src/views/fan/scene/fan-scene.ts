import { closeUp, FAN_GAP, fromAfar } from "../layout/fan";
import { polar, toDegrees } from "../layout/geometry";
import { estimateTextWidth, fitText } from "../layout/text";
import type {
  Bounds,
  FanLayout,
  FanSegment,
  TextLine,
  TextPlacement,
} from "../layout/types";
import { BADGE_RADIUS } from "../paint";
import { CIRCLE_TAB_HEIGHT, circleRow } from "./circle";
import { num } from "./format";
import { arcPath } from "./shape";
import type { ArcShape } from "./shape";
import type {
  ChartLabels,
  FanScene,
  SceneCircle,
  SceneGuide,
  SceneNode,
  SceneText,
  SlotContent,
  SlotLabel,
} from "./types";

const HALF = 2;
const QUARTER_TURN = 90;
const PLUS_FONT = 14;
const PLUS_SHIFT = 5;
const MIN_PLUS_ARC = 12;

/** Share of its font size the sex dot takes in front of a line. */
const DOT_WIDTH = 1;

const middleOf = (segment: FanSegment) => ({
  angle: (segment.startAngle + segment.endAngle) / HALF,
  radius: (segment.innerRadius + segment.outerRadius) / HALF,
});

const shapeOf = (segment: FanSegment): ArcShape => ({
  endAngle: segment.endAngle,
  innerRadius: segment.innerRadius,
  outerRadius: segment.outerRadius,
  scale: segment.scale,
  startAngle: segment.startAngle,
});

const rawText = (label: SlotLabel, line: TextLine): string =>
  ({
    called: label.called,
    given: label.given || label.name,
    name: label.name,
    surname: label.given ? label.surname : "",
    years: label.years,
  })[line.role];

/** Path the text of an arc line runs along, in reading direction. */
const arcTextPath = (
  segment: FanSegment,
  radius: number,
  { flipped, shift }: TextPlacement
): string => {
  const { endAngle, startAngle } = segment;
  // A face stands before the text, as it is read.
  const face = shift / radius;
  const from = polar(radius, flipped ? endAngle - face : startAngle + face);
  const to = polar(radius, flipped ? startAngle : endAngle);
  const sweep = flipped ? 0 : 1;
  const size = num(radius);
  // A slot spans half a turn at most, so the arc is never the large one.
  return `M${num(from.x)},${num(from.y)}A${size},${size} 0 0 ${sweep} ${num(to.x)},${num(to.y)}`;
};

interface Anchor {
  x: number;
  y: number;
  rotate: number;
}

const radialAnchor = (
  segment: FanSegment,
  { flipped, shift }: TextPlacement,
  offset: number
): Anchor => {
  const { angle, radius: middle } = middleOf(segment);
  const radius = middle + shift / HALF;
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
    ? radialAnchor(segment, placement, line.position)
    : { rotate: 0, x: 0, y: line.position };

const lineText = (
  segment: FanSegment,
  placement: TextPlacement,
  line: TextLine,
  text: string,
  dot: boolean
): SceneText => {
  const base = {
    bold: line.role !== "given" && line.role !== "years",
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
      path: arcTextPath(segment, line.position, placement),
    };
  }
  return {
    ...base,
    anchor: "middle",
    kind: "plain",
    ...anchorOf(segment, placement, line),
  };
};

const personTexts = (
  segment: FanSegment,
  placement: TextPlacement,
  label: SlotLabel
): SceneText[] => {
  const lines = placement.lines
    .map((line) => ({ line, raw: rawText(label, line) }))
    .filter((entry) => entry.raw);
  // The dot leads the dates, or the last line when no dates are shown.
  const years = lines.findIndex((entry) => entry.line.role === "years");
  const dotAt = years === -1 ? lines.length - 1 : years;
  return lines.map(({ line, raw }, position) => {
    const dot = position === dotAt && line.role !== "called";
    const room = line.maxLength - (dot ? line.fontSize * DOT_WIDTH : 0);
    return lineText(
      segment,
      placement,
      line,
      fitText(raw, room, line.fontSize),
      dot
    );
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

/** Room between the tab and the rounded end of a slot's edge. */
const CIRCLE_CORNER = 18;
/** On a narrow slot the tab moves towards the middle, keeping this much. */
const CIRCLE_MIN_CORNER = 8;
/** Room the implex badge in the middle of the edge keeps around it. */
const CIRCLE_CLEAR_OF_BADGE = BADGE_RADIUS + 3;

/**
 * Where the tab with a person's circle hangs on their slot. The rings of a
 * fan leave no room between them, so the tab sits on the outer edge of
 * the slot, towards its end, and reaches only halfway into the gap to the
 * next ring: it never touches the slot beyond. The root's tab hangs under
 * its disc, where the fan is open. A slot without room for the tab beside
 * the names and an implex badge shows none; its name still says it.
 */
const circleAt = (
  segment: FanSegment,
  label: SlotLabel | undefined
): SceneCircle | null => {
  const size = label?.circle;
  if (!size) {
    return null;
  }
  const row = circleRow(size);
  if (segment.ring === 0) {
    const below = segment.outerRadius + CIRCLE_TAB_HEIGHT / HALF;
    return { ...row, rotate: 0, x: 0, y: below };
  }
  const radius = segment.outerRadius - CIRCLE_TAB_HEIGHT / HALF;
  const middle = middleOf(segment).angle;
  const half = row.width / HALF;
  const clear = segment.badge
    ? middle + (CIRCLE_CLEAR_OF_BADGE + half) / radius
    : middle;
  const end = Math.max(
    segment.endAngle - (CIRCLE_CORNER + half) / radius,
    clear
  );
  if (end + (CIRCLE_MIN_CORNER + half) / radius > segment.endAngle) {
    return null;
  }
  const point = polar(radius, end);
  const below = Math.abs(end) > Math.PI / HALF;
  return {
    ...row,
    rotate: toDegrees(end) + (below ? HALF * QUARTER_TURN : 0),
    x: point.x,
    y: point.y,
  };
};

const closeUpOf = (segment: FanSegment, label: SlotLabel): SlotContent => {
  const { face, placement } = closeUp(segment, label.hasFace);
  return {
    avatar: face && {
      size: face.size,
      x: face.x - face.size / HALF,
      y: face.y - face.size / HALF,
    },
    texts: personTexts(segment, placement, label),
  };
};

const fromAfarOf = (segment: FanSegment, label: SlotLabel): SlotContent => ({
  avatar: null,
  texts: personTexts(
    segment,
    fromAfar(segment, estimateTextWidth(label.called, 1)),
    label
  ),
});

/** The box around a slot: its corners, and where its edge is furthest out. */
const boundsOf = ({
  endAngle,
  innerRadius,
  outerRadius,
  startAngle,
}: ArcShape): Bounds => {
  const corners = [startAngle, endAngle].flatMap((angle) => [
    polar(innerRadius, angle),
    polar(outerRadius, angle),
  ]);
  const quarter = Math.PI / HALF;
  for (
    let turn = Math.ceil(startAngle / quarter);
    turn * quarter <= endAngle;
    turn += 1
  ) {
    corners.push(polar(outerRadius, turn * quarter));
  }
  const xs = corners.map(({ x }) => x);
  const ys = corners.map(({ y }) => y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  return {
    height: Math.max(...ys) - minY,
    minX,
    minY,
    width: Math.max(...xs) - minX,
  };
};

const toNode = (segment: FanSegment, labels: ChartLabels): SceneNode => {
  const label =
    segment.personId === null ? undefined : labels.slots.get(segment.sosa);
  const shape = shapeOf(segment);
  return {
    box: boundsOf(shape),
    childId: segment.personId === null ? segment.childId : null,
    label: label?.aria ?? labels.addParent(segment.childId),
    personId: segment.personId,
    slot: {
      avatar: null,
      badge:
        segment.badge && segment.implex
          ? { ...segment.badge, text: `${segment.implex.occurrences}×` }
          : null,
      circle: circleAt(segment, label),
      closeUp: label ? () => closeUpOf(segment, label) : null,
      d: arcPath(shape),
      fromAfar: label ? () => fromAfarOf(segment, label) : null,
      implexGroup: segment.implex?.group ?? null,
      sex: label?.sex ?? null,
      shape,
      texts: label
        ? personTexts(segment, segment.textPlacement, label)
        : plusText(segment),
    },
    sosa: segment.sosa,
  };
};

/**
 * A slot is drawn when it shows a person, or, with `places`, when a
 * parent of a known person belongs there.
 */
const isDrawn = (segment: FanSegment, places: boolean): boolean =>
  segment.personId !== null || (places && segment.childId !== null);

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
const guides = (layout: FanLayout, places: boolean): SceneGuide[] => {
  const runs: GuideRun[] = [];
  let open = false;
  for (const segment of layout.segments) {
    const last = runs.at(-1);
    if (segment.ring === 0 || isDrawn(segment, places)) {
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
 * Empty slots are left out; faint ring guides keep the fan's shape
 * readable instead. With `places` (the tree is being edited) the slot of
 * a missing parent is drawn, so it can be filled.
 */
export const buildFanScene = (
  layout: FanLayout,
  labels: ChartLabels,
  places: boolean
): FanScene => ({
  bounds: layout.bounds,
  guides: guides(layout, places),
  nodes: layout.segments
    .filter((segment) => isDrawn(segment, places))
    .map((segment) => toNode(segment, labels)),
});
