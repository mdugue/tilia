import { estimateTextWidth, fitText } from "../layout";
import type { PedigreeBox, PedigreeLayout, PedigreeLink } from "../layout";
import { num } from "./format";
import type { ChartLabels, ChartScene, SceneNode, SceneText } from "./types";

const RADIUS = 6;
const INSET = 10;
const NAME_FONT = 12;
const SMALL_FONT = 10;
const NAME_BASELINE = 17;
const YEARS_BASELINE = 31;
const NUMBER_GAP = 8;
const PLUS_FONT = 16;
const PLUS_SHIFT = 5;
const HALF = 2;

const boxPath = ({ x, y, width, height }: PedigreeBox): string => {
  const r = num(RADIUS);
  const corner = (dx: number, dy: number) =>
    `a${r},${r} 0 0 1 ${num(dx * RADIUS)},${num(dy * RADIUS)}`;
  return [
    `M${num(x + RADIUS)},${num(y)}`,
    `h${num(width - RADIUS * HALF)}`,
    corner(1, 1),
    `v${num(height - RADIUS * HALF)}`,
    corner(-1, 1),
    `h${num(RADIUS * HALF - width)}`,
    corner(-1, -1),
    `v${num(RADIUS * HALF - height)}`,
    corner(1, -1),
    "Z",
  ].join("");
};

const linkPath = (link: PedigreeLink): string => {
  const [from, bend, turn, to] = link.points;
  return `M${num(from.x)},${num(from.y)}H${num(bend.x)}V${num(turn.y)}H${num(to.x)}`;
};

const plain = (
  box: PedigreeBox,
  part: string,
  text: string,
  options: Partial<Extract<SceneText, { kind: "plain" }>>
): SceneText => ({
  anchor: "start",
  bold: false,
  fontSize: SMALL_FONT,
  id: `t${box.sosa}-${part}`,
  kind: "plain",
  muted: true,
  rotate: 0,
  text,
  x: box.x + INSET,
  y: box.y + YEARS_BASELINE,
  ...options,
});

const personTexts = (
  box: PedigreeBox,
  name: string,
  years: string
): SceneText[] => {
  const number = String(box.sosa);
  const numberWidth = estimateTextWidth(number, SMALL_FONT) + NUMBER_GAP;
  const room = box.width - INSET * HALF;
  const texts = [
    plain(box, "name", fitText(name, room - numberWidth, NAME_FONT), {
      bold: true,
      fontSize: NAME_FONT,
      muted: false,
      y: box.y + NAME_BASELINE,
    }),
    plain(box, "sosa", number, {
      anchor: "end",
      x: box.x + box.width - INSET,
      y: box.y + NAME_BASELINE,
    }),
  ];
  if (years) {
    texts.push(plain(box, "years", fitText(years, room, SMALL_FONT), {}));
  }
  return texts;
};

const plusText = (box: PedigreeBox): SceneText[] => [
  plain(box, "add", "+", {
    anchor: "middle",
    fontSize: PLUS_FONT,
    x: box.x + box.width / HALF,
    y: box.y + box.height / HALF + PLUS_SHIFT,
  }),
];

const toNode = (box: PedigreeBox, labels: ChartLabels): SceneNode => {
  const label = labels.slots.get(box.sosa);
  const filled = box.personId !== null && label !== undefined;
  return {
    badge:
      box.implex?.primary === true
        ? {
            text: `${box.implex.occurrences}×`,
            x: box.x + box.width - RADIUS,
            y: box.y,
          }
        : null,
    childId: box.personId === null ? box.childId : null,
    d: boxPath(box),
    generation: box.generation,
    implexGroup: box.implex?.group ?? null,
    label: filled ? label.aria : labels.addParent,
    personId: box.personId,
    sex: filled ? label.sex : null,
    sosa: box.sosa,
    texts: filled ? personTexts(box, label.name, label.years) : plusText(box),
  };
};

export const buildPedigreeScene = (
  layout: PedigreeLayout,
  labels: ChartLabels
): ChartScene => ({
  bounds: layout.bounds,
  description: labels.description,
  kind: "pedigree",
  links: layout.links.map((link) => ({
    d: linkPath(link),
    id: `l${link.toSosa}`,
  })),
  nodes: layout.boxes.map((box) => toNode(box, labels)),
  title: labels.title,
});
