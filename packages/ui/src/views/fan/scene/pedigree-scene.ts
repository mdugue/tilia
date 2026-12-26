import { PERSON_BOX } from "../../family/person-size";
import { routePath } from "../../graph/layout/path";
import { estimateTextWidth, fitText } from "../layout/text";
import type { PedigreeBox, PedigreeLayout } from "../layout/types";
import { BADGE_RADIUS } from "../paint";
import { CIRCLE_TAB_HEIGHT, circleRow } from "./circle";
import { BOX_RADIUS, shapePath } from "./shape";
import type { SceneShape } from "./shape";
import type {
  ChartLabels,
  ChartScene,
  SceneAvatar,
  SceneCircle,
  SceneNode,
  SceneText,
  SceneVariant,
  SlotLabel,
} from "./types";

const INSET = 12;
const AVATAR = 32;
const AVATAR_INSET = 10;
const AVATAR_GAP = 10;
const TEXT_START = AVATAR_INSET + AVATAR + AVATAR_GAP;
const NAME_FONT = 14;
const SMALL_FONT = 12;
const NUMBER_FONT = 10;
/** Where the lines stand: a name of one line and of two, then the dates. */
const ONE_LINE = { name: [26], years: 42 };
const TWO_LINES = { name: [18, 35], years: 51 };
/** From afar only the name they are called by, as large as the box allows. */
const CALLED_FONT = 26;
const CALLED_BASELINE = 39;
const CALLED_AVATAR = 40;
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
    baseline = ONE_LINE.years,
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

const avatarAt = (box: PedigreeBox, size: number): SceneAvatar => ({
  size: size * box.scale,
  x: box.x + AVATAR_INSET * box.scale,
  y: box.y + (box.height - size * box.scale) / HALF,
});

/** Where a name breaks so that both lines fit and are about as long. */
const broken = (
  name: string,
  first: number,
  second: number
): [string, string] | null => {
  const words = name.split(" ");
  let best: [string, string] | null = null;
  let least = Infinity;
  for (let at = 1; at < words.length; at += 1) {
    const upper = words.slice(0, at).join(" ");
    const lower = words.slice(at).join(" ");
    const above = estimateTextWidth(upper, NAME_FONT);
    const below = estimateTextWidth(lower, NAME_FONT);
    const longer = Math.max(above, below);
    if (above <= first && below <= second && longer < least) {
      best = [upper, lower];
      least = longer;
    }
  }
  return best;
};

/** A name on one line or on two, as the browser wraps it in the tree. */
const nameLines = (
  { given, name, surname }: SlotLabel,
  first: number,
  second: number
): string[] => {
  if (estimateTextWidth(name, NAME_FONT) <= first) {
    return [name];
  }
  const lines = broken(name, first, second);
  if (lines) {
    return lines;
  }
  return given && surname
    ? [fitText(given, first, NAME_FONT), fitText(surname, second, NAME_FONT)]
    : [fitText(name, first, NAME_FONT)];
};

const personTexts = (box: PedigreeBox, label: SlotLabel): SceneText[] => {
  const number = String(box.sosa);
  const numberWidth = estimateTextWidth(number, NUMBER_FONT) + NUMBER_GAP;
  const { width } = PERSON_BOX;
  const room = width - TEXT_START - INSET;
  const lines = nameLines(label, room - numberWidth, room);
  const at = lines.length > 1 ? TWO_LINES : ONE_LINE;
  return [
    ...lines.map((line, index) =>
      plain(box, `name-${index}`, line, {
        baseline: at.name[index],
        fontSize: NAME_FONT,
        medium: true,
        muted: false,
      })
    ),
    plain(box, "sosa", number, {
      anchor: "end",
      at: width - INSET,
      baseline: at.name[0],
      fontSize: NUMBER_FONT,
    }),
    // The dot follows the name even when no dates are known.
    plain(box, "years", fitText(label.years, room, SMALL_FONT), {
      baseline: at.years,
      dot: true,
    }),
  ];
};

/** The box from afar: a larger face and one name. */
const fromAfar = (box: PedigreeBox, { called }: SlotLabel): SceneVariant => {
  const at = AVATAR_INSET + CALLED_AVATAR + AVATAR_GAP;
  return {
    avatar: avatarAt(box, CALLED_AVATAR),
    texts: [
      plain(
        box,
        "called",
        fitText(called, PERSON_BOX.width - at - INSET, CALLED_FONT),
        {
          at,
          baseline: CALLED_BASELINE,
          fontSize: CALLED_FONT,
          medium: true,
          muted: false,
        }
      ),
    ],
  };
};

const plusText = (box: PedigreeBox): SceneText[] => [
  plain(box, "add", "+", {
    anchor: "middle",
    at: PERSON_BOX.width / HALF,
    baseline: PERSON_BOX.height / HALF + PLUS_SHIFT,
    fontSize: PLUS_FONT,
  }),
];

const toNode = (box: PedigreeBox, labels: ChartLabels): SceneNode => {
  const label = labels.slots.get(box.sosa);
  const filled = box.personId !== null && label !== undefined;
  const shape = shapeOf(box);
  return {
    circle: filled ? circleAt(box, label) : null,
    avatar: filled ? avatarAt(box, AVATAR) : null,
    badge:
      box.implex?.primary === true
        ? {
            text: `${box.implex.occurrences}×`,
            x: box.x + box.width - BOX_RADIUS * box.scale,
            y: box.y,
          }
        : null,
    closeUp: null,
    fromAfar: filled ? () => fromAfar(box, label) : null,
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
        d: routePath(link.points),
        id: `l${link.toSosa}`,
        points: link.points,
        scale: drawn.get(link.toSosa) ?? 1,
        toSosa: link.toSosa,
      })),
    nodes: boxes.map((box) => toNode(box, labels)),
    title: labels.title,
  };
};
