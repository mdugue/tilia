import { SABINE_ANCESTORS, demoName } from "./demo-family";
import { html } from "./html";
import type { Markup } from "./html";
import { kekuleGeneration } from "./kekule";

/**
 * The little tree the Kekulé calculator draws: the person with number 1 at
 * the bottom and, generation by generation upwards, the two parents of the
 * person below, the one on the way to the number filled. Names come from
 * Sabine Wolf's ahnentafel in the demo family. Drawn on the site's build
 * and again in the visitor's browser.
 */

/** The words of the tree, as the lexicon carries them. */
export interface KekuleTreeTexts {
  father: string;
  mother: string;
  /** Under the 1 when the demo family has no name for it. */
  person: string;
  /** Between the rows left out of a long way: `{count}` generations. */
  skipped: string;
}

const WIDTH = 320;
const ROW = 60;
const BOX = 40;
const PAIR_WIDTH = 148;
const LEFT_X = 6;
const RIGHT_X = WIDTH - 6 - PAIR_WIDTH;
const ONE_WIDTH = 168;
/** Longer ways keep their first and last generations and leave a gap between. */
const MOST_ROWS = 10;
const KEPT_BELOW = 4;
const KEPT_ABOVE = 4;

/** The numbers on the way from 1 out to `number`, 1 first. */
export const kekuleWay = (number: number): number[] => {
  const way: number[] = [];
  for (let step = number; step >= 1; step = Math.floor(step / 2)) {
    way.unshift(step);
  }
  return way;
};

type Row = { gap: number } | { number: number; step: number };

/** The rows the tree shows, from the bottom; long ways get one gap. */
const rowsOf = (way: readonly number[]): Row[] => {
  const rows: Row[] = way.map((number, step) => ({ number, step }));
  if (rows.length <= MOST_ROWS) {
    return rows;
  }
  const hidden = rows.length - KEPT_BELOW - KEPT_ABOVE;
  return [
    ...rows.slice(0, KEPT_BELOW),
    { gap: hidden },
    ...rows.slice(-KEPT_ABOVE),
  ];
};

const fill = (template: string, count: number): string =>
  template.replace("{count}", String(count));

interface Place {
  center: number;
  label: string;
  /** target: the number looked up; way: a person on the way to it. */
  state: "target" | "way" | "off";
  number: number;
  width: number;
  x: number;
}

const card = (place: Place, y: number): Markup => {
  const key = SABINE_ANCESTORS[place.number];
  const name = key ? demoName(key) : "";
  const target = place.state === "target";
  const cls = { off: "fig-box", target: "fig-mark", way: "fig-box kt-way" }[
    place.state
  ];
  const textCls = target ? "fig-text fig-on-mark" : "fig-text";
  const middle = place.x + place.width / 2;
  return html`<g class="${place.state === "off" ? "kt-off" : "kt-on"}">
    <rect
      class="${cls}"
      x="${place.x}"
      y="${y}"
      width="${place.width}"
      height="${BOX}"
      rx="6"
    />
    <text
      class="${textCls}"
      x="${middle}"
      y="${name ? y + 15 : y + BOX / 2}"
      text-anchor="middle"
      dominant-baseline="central"
    >
      <tspan class="kt-number">${place.number}</tspan
      >${place.label ? ` · ${place.label}` : ""}
    </text>
    ${
      name
        ? html`<text
            class="${textCls} fig-label kt-name"
            x="${middle}"
            y="${y + 29}"
            text-anchor="middle"
            dominant-baseline="central"
            >${name}</text
          >`
        : null
    }
  </g>`;
};

/** The two parents above `child`, with the line that joins them to it. */
const pair = (
  child: number,
  chosen: number,
  target: number,
  y: number,
  from: number,
  texts: KekuleTreeTexts
): Markup => {
  const father = child * 2;
  const stateOf = (number: number): Place["state"] => {
    if (number !== chosen) {
      return "off";
    }
    return number === target ? "target" : "way";
  };
  const places: Place[] = [
    {
      center: LEFT_X + PAIR_WIDTH / 2,
      label: texts.father,
      state: stateOf(father),
      number: father,
      width: PAIR_WIDTH,
      x: LEFT_X,
    },
    {
      center: RIGHT_X + PAIR_WIDTH / 2,
      label: texts.mother,
      state: stateOf(father + 1),
      number: father + 1,
      width: PAIR_WIDTH,
      x: RIGHT_X,
    },
  ];
  const [left, right] = places;
  const joint = y + BOX + (ROW - BOX) / 2;
  return html`
    <path
      class="fig-line"
      d="M${from} ${y + ROW}V${joint}M${left?.center} ${y + BOX}V${joint}H${right?.center}V${y + BOX}"
    />
    ${places.map((place) => card(place, y))}
  `;
};

/** Where the marked card of a row stands, for the line to the row above. */
const centerOf = (number: number, step: number): number => {
  if (step === 0) {
    return WIDTH / 2;
  }
  return number % 2 === 0 ? LEFT_X + PAIR_WIDTH / 2 : RIGHT_X + PAIR_WIDTH / 2;
};

/** The tree of the way from 1 to `number`, as SVG. */
export const kekuleTree = (number: number, texts: KekuleTreeTexts): Markup => {
  const way = kekuleWay(number);
  const rows = rowsOf(way);
  const height = rows.length * ROW - (ROW - BOX) + 2;
  const yOf = (index: number): number => (rows.length - 1 - index) * ROW + 1;
  const parts: Markup[] = [];
  let below = WIDTH / 2;
  for (const [index, row] of rows.entries()) {
    const y = yOf(index);
    if ("gap" in row) {
      parts.push(html`
        <path
          class="fig-line fig-dashed"
          d="M${below} ${y + ROW}V${y + BOX / 2 + 10}"
        />
        <text
          class="fig-text fig-label"
          x="${WIDTH / 2}"
          y="${y + BOX / 2}"
          text-anchor="middle"
          dominant-baseline="central"
          >${fill(texts.skipped, row.gap)}</text
        >
      `);
      below = WIDTH / 2;
      continue;
    }
    if (row.step === 0) {
      const { 1: key } = SABINE_ANCESTORS;
      parts.push(
        card(
          {
            center: WIDTH / 2,
            label: key ? "" : texts.person,
            state: number === 1 ? "target" : "way",
            number: 1,
            width: ONE_WIDTH,
            x: (WIDTH - ONE_WIDTH) / 2,
          },
          y
        )
      );
    } else {
      const child = Math.floor(row.number / 2);
      parts.push(pair(child, row.number, number, y, below, texts));
    }
    below = centerOf(row.number, row.step);
  }
  return html`<svg
    class="kekule-tree"
    viewBox="0 0 ${WIDTH} ${height}"
    data-generations="${kekuleGeneration(number)}"
  >
    ${parts}
  </svg>`;
};
