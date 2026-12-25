import { PEDIGREE_DEFAULTS } from "../layout/pedigree";
import { estimateTextWidth, fitText } from "../layout/text";
import type { PedigreeBox, PedigreeLayout } from "../layout/types";
import { BADGE_RADIUS } from "../paint";
import { CIRCLE_TAB_HEIGHT, circleRow } from "./circle";
import { BOX_RADIUS, elbowPath, shapePath } from "./shape";
import type { SceneShape } from "./shape";
import type {
  ChartLabels,
  ChartScene,
  SceneCircle,
  SceneNode,
  SceneText,
  SlotLabel,
} from "./types";

const INSET = 10;
const AVATAR = 24;
const AVATAR_INSET = 8;
const AVATAR_GAP = 8;
const TEXT_START = AVATAR_INSET + AVATAR + AVATAR_GAP;
const NAME_FONT = 12;
const SMALL_FONT = 10;
const NAME_BASELINE = 19;
const YEARS_BASELINE = 33;
const NUMBER_GAP = 8;
const PLUS_FONT = 16;
const PLUS_SHIFT = 5;
const HALF = 2;

const shapeOf = ({ x, y, width, height, scale }: PedigreeBox): SceneShape => ({
  height,
  kind: "box",
  scale,
  width,
  x,
  y,
});

/** A line of text in a box, placed and sized as in one of full size. */
const plain = (
  { scale, sosa, x, y }: PedigreeBox,
  part: string,
  text: string,
  {
    at = TEXT_START,
    baseline = YEARS_BASELINE,
    fontSize = SMALL_FONT,
    ...options
  }: Partial<Extract<SceneText, { kind: "plain" }>> & {
    at?: number;
    baseline?: number;
  }
): SceneText => ({
  anchor: "start",
  bold: false,
  fontSize: fontSize * scale,
  id: `t${sosa}-${part}`,
  kind: "plain",
  muted: true,
  rotate: 0,
  text,
  x: x + at * scale,
  y: y + baseline * scale,
  ...options,
});

/**
 * Room at the box's end the implex badge of the box below takes, which
 * sits on that box's upper edge.
 */
const CIRCLE_CLEAR_OF_BADGE = BOX_RADIUS + BADGE_RADIUS + 3;
/** The tab reaches this far below the box, half the gap to the next one. */
const CIRCLE_BELOW = 4;

/**
 * Where the tab with a person's circle hangs: under the box, near its
 * end, as the dots hang under a card in the tree. The boxes of a pedigree
 * stand close, so the tab sits on the lower edge and reaches only halfway
 * to the next box.
 */
const circleAt = (box: PedigreeBox, label: SlotLabel): SceneCircle | null => {
  if (!label.circle) {
    return null;
  }
  const row = circleRow(label.circle);
  return {
    ...row,
    rotate: 0,
    x:
      box.x +
      box.width -
      (CIRCLE_CLEAR_OF_BADGE + row.width / HALF) * box.scale,
    y:
      box.y +
      box.height +
      (CIRCLE_BELOW - CIRCLE_TAB_HEIGHT / HALF) * box.scale,
  };
};

const personTexts = (
  box: PedigreeBox,
  { name, years }: SlotLabel
): SceneText[] => {
  const number = String(box.sosa);
  const numberWidth = estimateTextWidth(number, SMALL_FONT) + NUMBER_GAP;
  const { boxWidth } = PEDIGREE_DEFAULTS;
  const room = boxWidth - TEXT_START - INSET;
  return [
    plain(box, "name", fitText(name, room - numberWidth, NAME_FONT), {
      baseline: NAME_BASELINE,
      bold: true,
      fontSize: NAME_FONT,
      muted: false,
    }),
    plain(box, "sosa", number, {
      anchor: "end",
      at: boxWidth - INSET,
      baseline: NAME_BASELINE,
    }),
    // The dot follows the name even when no dates are known.
    plain(box, "years", fitText(years, room, SMALL_FONT), { dot: true }),
  ];
};

const plusText = (box: PedigreeBox): SceneText[] => [
  plain(box, "add", "+", {
    anchor: "middle",
    at: PEDIGREE_DEFAULTS.boxWidth / HALF,
    baseline: PEDIGREE_DEFAULTS.boxHeight / HALF + PLUS_SHIFT,
    fontSize: PLUS_FONT,
  }),
];

const toNode = (box: PedigreeBox, labels: ChartLabels): SceneNode => {
  const label = labels.slots.get(box.sosa);
  const filled = box.personId !== null && label !== undefined;
  const shape = shapeOf(box);
  return {
    circle: filled ? circleAt(box, label) : null,
    avatar: filled
      ? {
          size: AVATAR * box.scale,
          x: box.x + AVATAR_INSET * box.scale,
          y: box.y + (box.height - AVATAR * box.scale) / HALF,
        }
      : null,
    badge:
      box.implex?.primary === true
        ? {
            text: `${box.implex.occurrences}×`,
            x: box.x + box.width - BOX_RADIUS * box.scale,
            y: box.y,
          }
        : null,
    closeUp: null,
    childId: box.personId === null ? box.childId : null,
    d: shapePath(shape),
    implexGroup: box.implex?.group ?? null,
    label: filled ? label.aria : labels.addParent(box.childId),
    personId: box.personId,
    sex: filled ? label.sex : null,
    scale: box.scale,
    shape,
    sosa: box.sosa,
    texts: filled ? personTexts(box, label) : plusText(box),
  };
};

/**
 * The boxes of a pedigree with their lines. With `places` (the tree is
 * being edited) the box of a missing parent is drawn, so it can be
 * filled; otherwise only persons are, and the lines that lead to them.
 */
export const buildPedigreeScene = (
  layout: PedigreeLayout,
  labels: ChartLabels,
  places: boolean
): ChartScene => {
  const boxes = places
    ? layout.boxes
    : layout.boxes.filter((box) => box.personId !== null);
  const drawn = new Map(boxes.map((box) => [box.sosa, box.scale]));
  return {
    bounds: layout.bounds,
    description: labels.description,
    kind: "pedigree",
    links: layout.links
      .filter((link) => drawn.has(link.toSosa))
      .map((link) => ({
        d: elbowPath(link.points),
        id: `l${link.toSosa}`,
        points: link.points,
        scale: drawn.get(link.toSosa) ?? 1,
        toSosa: link.toSosa,
      })),
    nodes: boxes.map((box) => toNode(box, labels)),
    title: labels.title,
  };
};
